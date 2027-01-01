#!/usr/bin/env python3
"""Read-only validation of a SQLite snapshot against PostgreSQL target contracts."""
from __future__ import annotations

import hashlib
import json
import sqlite3
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

EXPECTED_TABLES = (
    "order_inquiries", "products", "product_variants", "commerce_orders",
    "commerce_order_items", "payment_transactions", "rate_limits", "audit_events",
    "cart_checkout_requests", "cart_checkout_request_items",
    "ai_knowledge_sources", "ai_knowledge_chunks", "ai_conversations", "ai_messages",
    "ai_tickets", "ai_ticket_events", "ai_agent_feedback",
)

REQUIRED_COLUMNS = {
    "order_inquiries": ("id", "customer_name", "phone", "inquiry_type", "quantity", "details", "ai_consent_recorded", "status", "created_at"),
    "products": ("id", "slug", "name_fa", "name_en", "category", "status", "created_at"),
    "product_variants": ("id", "product_id", "sku", "price_toman", "currency_code", "price_minor_units", "stock_quantity", "is_active"),
    "commerce_orders": ("id", "order_number", "idempotency_key", "customer_name", "phone", "subtotal_toman", "shipping_toman", "total_toman", "currency_code", "subtotal_minor_units", "discount_minor_units", "tax_minor_units", "shipping_minor_units", "total_minor_units", "status", "created_at"),
    "commerce_order_items": ("id", "order_id", "product_name_snapshot", "production_status", "unit_price_toman", "currency_code", "unit_price_minor_units", "discount_minor_units", "tax_minor_units", "line_total_minor_units", "quantity", "line_total_toman", "created_at"),
    "payment_transactions": ("id", "order_id", "provider", "amount_toman", "currency_code", "amount_minor_units", "status", "idempotency_key", "created_at"),
    "rate_limits": ("scope", "key_hash", "count", "reset_at"),
    "audit_events": ("id", "event_type", "entity_type", "entity_id", "payload_json", "created_at"),
    "cart_checkout_requests": ("id", "request_number", "idempotency_key", "customer_name", "phone", "subtotal_toman", "currency_code", "subtotal_minor_units", "discount_minor_units", "tax_minor_units", "shipping_minor_units", "total_minor_units", "status", "created_at"),
    "cart_checkout_request_items": ("id", "request_id", "product_name_snapshot", "review_status", "unit_price_toman", "currency_code", "unit_price_minor_units", "discount_minor_units", "tax_minor_units", "line_total_minor_units", "quantity", "line_total_toman", "created_at"),
    "ai_knowledge_sources": ("id", "title", "category", "content", "sha256", "status", "uploaded_by", "created_at", "updated_at"),
    "ai_knowledge_chunks": ("id", "source_id", "ordinal", "content", "start_offset", "end_offset"),
    "ai_conversations": ("id", "language", "status", "intent", "consent_recorded", "created_at", "updated_at"),
    "ai_messages": ("id", "conversation_id", "role", "content", "source_ids_json", "created_at"),
    "ai_tickets": ("id", "ticket_number", "customer_name", "contact", "subject", "description", "category", "priority", "status", "consent_recorded", "created_at", "updated_at"),
    "ai_ticket_events": ("id", "ticket_id", "event_type", "created_at"),
    "ai_agent_feedback": ("id", "conversation_id", "rating", "created_at"),
}

BIGINT_COLUMNS = {
    "price_toman", "subtotal_toman", "shipping_toman", "total_toman",
    "unit_price_toman", "line_total_toman", "amount_toman", "reset_at",
}
INTEGER_COLUMNS = {"quantity", "stock_quantity", "count", "ordinal", "start_offset", "end_offset", "consent_recorded"}
BOOLEAN_COLUMNS = {"is_active", "ai_consent_recorded"}
TIMESTAMP_COLUMNS = {
    "created_at", "updated_at", "production_updated_at", "reviewed_at", "verified_at",
}
JSONB_COLUMNS = {"audit_events": {"payload_json"}}
LINE_POSITION_RULES = {
    "commerce_order_items": {
        "parent": "order_id",
        "strategy": "ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY created_at, id) - 1",
    },
    "cart_checkout_request_items": {
        "parent": "request_id",
        "strategy": "ROW_NUMBER() OVER (PARTITION BY request_id ORDER BY created_at, id) - 1",
    },
}


class DuplicateJsonKey(ValueError):
    pass


def quote_identifier(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def duplicate_key_guard(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result = {}
    for key, value in pairs:
        if key in result:
            raise DuplicateJsonKey("duplicate JSON object key")
        result[key] = value
    return result


def contains_nul(value: Any) -> bool:
    if isinstance(value, str):
        return "\x00" in value
    if isinstance(value, list):
        return any(contains_nul(item) for item in value)
    if isinstance(value, dict):
        return any(contains_nul(key) or contains_nul(item) for key, item in value.items())
    return False


def row_reference(table: str, row: sqlite3.Row, primary_key: list[str]) -> str:
    values = [row[column] for column in primary_key] if primary_key else []
    payload = json.dumps([table, values], ensure_ascii=False, sort_keys=True, default=str, separators=(",", ":"))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:20]


def preflight(snapshot_path: Path, manifest_path: Path) -> dict[str, Any]:
    issues: dict[tuple[str, str, str | None], dict[str, Any]] = {}

    def add_issue(code: str, table: str, column: str | None = None, reference: str | None = None) -> None:
        key = (code, table, column)
        if key not in issues:
            issues[key] = {"code": code, "table": table, "column": column, "count": 0, "sample_refs": []}
        item = issues[key]
        item["count"] += 1
        if reference and len(item["sample_refs"]) < 5 and reference not in item["sample_refs"]:
            item["sample_refs"].append(reference)

    snapshot_path = snapshot_path.expanduser().resolve()
    manifest_path = manifest_path.expanduser().resolve()
    manifest: dict[str, Any] = {}
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        if manifest.get("format") != "nematisport.sqlite.snapshot-audit.v1":
            add_issue("snapshot_manifest_format_invalid", "_snapshot")
        expected_hash = manifest.get("snapshot", {}).get("sha256")
        actual_hash = sha256_file(snapshot_path)
        if not expected_hash or actual_hash != expected_hash:
            add_issue("snapshot_checksum_mismatch", "_snapshot")
    except Exception:
        add_issue("snapshot_manifest_invalid", "_snapshot")

    table_reports: dict[str, Any] = {}
    derived_columns: dict[str, Any] = {}
    if any(key[0] in {"snapshot_manifest_format_invalid", "snapshot_checksum_mismatch", "snapshot_manifest_invalid"} for key in issues):
        return build_report(manifest, table_reports, derived_columns, issues)

    connection = sqlite3.connect(snapshot_path.as_uri() + "?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    try:
        integrity = [row[0] for row in connection.execute("PRAGMA integrity_check").fetchall()]
        if integrity != ["ok"]:
            add_issue("sqlite_integrity_check_failed", "_database")
        fk_violations = connection.execute("PRAGMA foreign_key_check").fetchall()
        for violation in fk_violations:
            table = str(violation[0])
            add_issue("foreign_key_violation", table)

        actual_tables = {
            row[0] for row in connection.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
            ).fetchall()
        }
        for table_name in EXPECTED_TABLES:
            if table_name not in actual_tables:
                add_issue("required_source_table_missing", table_name)
        for table_name in sorted(actual_tables - set(EXPECTED_TABLES)):
            add_issue("unexpected_source_table", table_name)

        for table_name in EXPECTED_TABLES:
            if table_name not in actual_tables:
                continue
            quoted = quote_identifier(table_name)
            info = connection.execute("PRAGMA table_info(" + quoted + ")").fetchall()
            column_names = {row["name"] for row in info}
            for required in REQUIRED_COLUMNS[table_name]:
                if required not in column_names:
                    add_issue("required_target_column_missing", table_name, required)

            pk_columns = [
                row["name"] for row in sorted(
                    (item for item in info if item["pk"]),
                    key=lambda item: item["pk"]
                )
            ]
            row_cursor = connection.execute("SELECT * FROM " + quoted)
            row_count = 0

            for row in row_cursor:
                row_count += 1
                reference = row_reference(table_name, row, pk_columns)
                for column in REQUIRED_COLUMNS[table_name]:
                    if column in column_names and row[column] is None:
                        add_issue("required_value_null", table_name, column, reference)

                for column in column_names:
                    value = row[column]
                    if value is None:
                        continue
                    if column in BIGINT_COLUMNS or column.endswith("_minor_units"):
                        if not isinstance(value, int) or not -(2**63) <= value <= (2**63 - 1):
                            add_issue("integer_storage_type_mismatch", table_name, column, reference)
                    elif column in INTEGER_COLUMNS:
                        if not isinstance(value, int) or not -(2**31) <= value <= (2**31 - 1):
                            add_issue("integer_storage_type_mismatch", table_name, column, reference)
                    elif column in BOOLEAN_COLUMNS:
                        if not isinstance(value, int) or value not in (0, 1):
                            add_issue("boolean_value_invalid", table_name, column, reference)
                    elif column in TIMESTAMP_COLUMNS:
                        if not isinstance(value, str):
                            add_issue("timestamp_storage_type_mismatch", table_name, column, reference)
                        else:
                            try:
                                parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
                                if parsed.tzinfo is None or parsed.utcoffset() is None:
                                    add_issue("timestamp_timezone_missing", table_name, column, reference)
                            except ValueError:
                                add_issue("timestamp_value_invalid", table_name, column, reference)
                    elif column in JSONB_COLUMNS.get(table_name, set()):
                        if not isinstance(value, str):
                            add_issue("jsonb_storage_type_mismatch", table_name, column, reference)
                        else:
                            try:
                                parsed_json = json.loads(value, object_pairs_hook=duplicate_key_guard)
                                if contains_nul(parsed_json):
                                    add_issue("jsonb_nul_character_invalid", table_name, column, reference)
                            except (ValueError, TypeError):
                                add_issue("invalid_jsonb_value", table_name, column, reference)
                    else:
                        if not isinstance(value, str):
                            add_issue("text_storage_type_mismatch", table_name, column, reference)

            table_reports[table_name] = {
                "row_count": row_count,
                "column_count": len(info),
                "primary_key_columns": pk_columns,
            }

        for table_name, rule in LINE_POSITION_RULES.items():
            if table_name not in actual_tables:
                continue
            quoted = quote_identifier(table_name)
            parent = quote_identifier(rule["parent"])
            group_count = connection.execute(
                "SELECT COUNT(DISTINCT " + parent + ") FROM " + quoted
            ).fetchone()[0]
            rows = connection.execute("SELECT COUNT(*) FROM " + quoted).fetchone()[0]
            derived_columns[table_name + ".line_position"] = {
                "rows": rows,
                "parent_groups": group_count,
                "strategy": rule["strategy"],
                "deterministic": True,
            }
    finally:
        connection.close()

    return build_report(manifest, table_reports, derived_columns, issues)


def build_report(
    manifest: dict[str, Any],
    table_reports: dict[str, Any],
    derived_columns: dict[str, Any],
    issue_map: dict[tuple[str, str, str | None], dict[str, Any]],
) -> dict[str, Any]:
    ordered = sorted(issue_map.values(), key=lambda item: (item["table"], item["code"], item["column"] or ""))
    blockers = sum(item["count"] for item in ordered)
    return {
        "format": "nematisport.postgres-migration-preflight.v1",
        "status": "PASS" if blockers == 0 else "FAIL",
        "blocker_count": blockers,
        "issue_group_count": len(ordered),
        "issues": ordered,
        "source_snapshot_sha256": manifest.get("snapshot", {}).get("sha256"),
        "source_schema_sha256": manifest.get("schema_sha256"),
        "source_content_sha256": manifest.get("content_sha256"),
        "tables": table_reports,
        "derived_columns": derived_columns,
        "production_database_accessed": False,
        "data_import_performed": False,
    }


def main() -> int:
    if len(sys.argv) != 3:
        print("Usage: migration-preflight.py <snapshot.sqlite> <manifest.json>", file=sys.stderr)
        return 2
    try:
        report = preflight(Path(sys.argv[1]), Path(sys.argv[2]))
        print(json.dumps(report, ensure_ascii=False, sort_keys=True))
        return 0 if report["status"] == "PASS" else 1
    except Exception as error:
        print(json.dumps({
            "format": "nematisport.postgres-migration-preflight.v1",
            "status": "FAIL",
            "blocker_count": 1,
            "issue_group_count": 1,
            "issues": [{"code": "preflight_execution_error", "table": "_preflight", "column": None, "count": 1, "sample_refs": []}],
            "error_class": type(error).__name__,
            "production_database_accessed": False,
            "data_import_performed": False,
        }, ensure_ascii=False, sort_keys=True))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
