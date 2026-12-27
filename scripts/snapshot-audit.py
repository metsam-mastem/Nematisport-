#!/usr/bin/env python3
"""Create a consistent, privacy-preserving SQLite snapshot and audit manifest."""
from __future__ import annotations

import base64
import hashlib
import json
import os
import sqlite3
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def quote_identifier(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def canonical_value(value: Any) -> dict[str, Any]:
    if value is None:
        return {"t": "null"}
    if isinstance(value, bytes):
        return {"t": "blob", "v": base64.b64encode(value).decode("ascii")}
    if isinstance(value, bool):
        return {"t": "integer", "v": int(value)}
    if isinstance(value, int):
        return {"t": "integer", "v": value}
    if isinstance(value, float):
        return {"t": "real", "v": value.hex()}
    if isinstance(value, str):
        return {"t": "text", "v": value}
    raise TypeError("unsupported SQLite value type: " + type(value).__name__)


def canonical_json(value: Any) -> bytes:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")


def schema_inventory(connection: sqlite3.Connection) -> tuple[list[dict[str, Any]], str]:
    objects = connection.execute(
        """
        SELECT type, name, tbl_name, COALESCE(sql, '')
        FROM sqlite_master
        WHERE name NOT LIKE 'sqlite_%'
        ORDER BY type, name, tbl_name
        """
    ).fetchall()
    digest = hashlib.sha256()
    for item in objects:
        digest.update(canonical_json(item))
        digest.update(b"\n")

    tables: list[dict[str, Any]] = []
    table_names = connection.execute(
        "SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    ).fetchall()

    for table_name, create_sql in table_names:
        quoted = quote_identifier(table_name)
        columns = connection.execute("PRAGMA table_info(" + quoted + ")").fetchall()
        foreign_keys = connection.execute("PRAGMA foreign_key_list(" + quoted + ")").fetchall()
        index_rows = connection.execute("PRAGMA index_list(" + quoted + ")").fetchall()
        indexes = []
        for index in index_rows:
            index_name = index[1]
            index_columns = connection.execute(
                "PRAGMA index_info(" + quote_identifier(index_name) + ")"
            ).fetchall()
            indexes.append({
                "name": index_name,
                "unique": bool(index[2]),
                "origin": index[3],
                "partial": bool(index[4]) if len(index) > 4 else False,
                "columns": [row[2] for row in sorted(index_columns, key=lambda row: row[0])],
            })
        tables.append({
            "name": table_name,
            "create_sql_sha256": hashlib.sha256((create_sql or "").encode("utf-8")).hexdigest(),
            "columns": [
                {
                    "name": row[1],
                    "type": row[2],
                    "not_null": bool(row[3]),
                    "default": row[4],
                    "primary_key_position": row[5],
                }
                for row in columns
            ],
            "primary_key": [
                row[1] for row in sorted((row for row in columns if row[5]), key=lambda row: row[5])
            ],
            "foreign_keys": [
                {
                    "id": row[0],
                    "sequence": row[1],
                    "referenced_table": row[2],
                    "source_column": row[3],
                    "referenced_column": row[4],
                    "on_update": row[5],
                    "on_delete": row[6],
                    "match": row[7],
                }
                for row in foreign_keys
            ],
            "indexes": sorted(indexes, key=lambda item: item["name"]),
        })
    return tables, digest.hexdigest()


def audit_table(connection: sqlite3.Connection, table: dict[str, Any]) -> dict[str, Any]:
    name = table["name"]
    quoted = quote_identifier(name)
    primary_key = table["primary_key"]
    if primary_key:
        order = ", ".join(quote_identifier(column) for column in primary_key)
        query = "SELECT * FROM " + quoted + " ORDER BY " + order
    else:
        query = "SELECT rowid, * FROM " + quoted + " ORDER BY rowid"

    digest = hashlib.sha256()
    row_count = 0
    cursor = connection.execute(query)
    for row in cursor:
        digest.update(canonical_json([canonical_value(value) for value in row]))
        digest.update(b"\n")
        row_count += 1
    return {
        "row_count": row_count,
        "content_sha256": digest.hexdigest(),
        "primary_key": primary_key,
        "column_count": len(table["columns"]),
        "foreign_key_count": len(table["foreign_keys"]),
        "index_count": len(table["indexes"]),
    }


def create_snapshot(source_path: Path, output_path: Path) -> dict[str, Any]:
    source_path = source_path.expanduser().resolve()
    output_path = output_path.expanduser().resolve()
    if not source_path.is_file():
        raise FileNotFoundError("source SQLite database does not exist")
    if source_path == output_path or source_path.is_relative_to(output_path):
        raise ValueError("output path must not contain or replace the source database")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.mkdir(mode=0o700)

    try:
        source_uri = source_path.as_uri() + "?mode=ro"
        source = sqlite3.connect(source_uri, uri=True, timeout=30)
        destination_path = output_path / "snapshot.sqlite"
        destination = sqlite3.connect(destination_path, timeout=30)
        try:
            source.execute("PRAGMA query_only=ON")
            source.backup(destination, pages=256, sleep=0.05)
            destination.commit()
            integrity_rows = destination.execute("PRAGMA integrity_check").fetchall()
            integrity = [row[0] for row in integrity_rows]
            if integrity != ["ok"]:
                raise RuntimeError("SQLite integrity check failed")
            violations = destination.execute("PRAGMA foreign_key_check").fetchall()
            if violations:
                raise RuntimeError("SQLite foreign-key check failed")

            tables, schema_hash = schema_inventory(destination)
            table_audits = {
                table["name"]: audit_table(destination, table)
                for table in tables
            }
            content_digest = hashlib.sha256()
            for table_name in sorted(table_audits):
                content_digest.update(table_name.encode("utf-8"))
                content_digest.update(b"\0")
                content_digest.update(table_audits[table_name]["content_sha256"].encode("ascii"))
                content_digest.update(b"\n")

            page_count = destination.execute("PRAGMA page_count").fetchone()[0]
            page_size = destination.execute("PRAGMA page_size").fetchone()[0]
            freelist_count = destination.execute("PRAGMA freelist_count").fetchone()[0]
            sqlite_version = destination.execute("SELECT sqlite_version()").fetchone()[0]
        finally:
            destination.close()
            source.close()

        snapshot_hash = sha256_file(destination_path)
        snapshot_size = destination_path.stat().st_size
        manifest = {
            "format": "nematisport.sqlite.snapshot-audit.v1",
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "sqlite_version": sqlite_version,
            "integrity_check": "ok",
            "foreign_key_violations": [],
            "table_count": len(tables),
            "row_count": sum(item["row_count"] for item in table_audits.values()),
            "schema_sha256": schema_hash,
            "content_sha256": content_digest.hexdigest(),
            "snapshot": {
                "file": "snapshot.sqlite",
                "size_bytes": snapshot_size,
                "sha256": snapshot_hash,
                "page_count": page_count,
                "page_size": page_size,
                "freelist_count": freelist_count,
            },
            "tables": {
                table["name"]: {
                    **table,
                    **table_audits[table["name"]],
                }
                for table in tables
            },
        }
        manifest_path = output_path / "manifest.json"
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        os.chmod(destination_path, 0o600)
        os.chmod(manifest_path, 0o600)
        return {
            "status": "PASS",
            "snapshot": str(destination_path),
            "manifest": str(manifest_path),
            "snapshot_sha256": snapshot_hash,
            "schema_sha256": schema_hash,
            "content_sha256": content_digest.hexdigest(),
            "table_count": len(tables),
            "row_count": manifest["row_count"],
            "integrity_check": "ok",
            "foreign_key_violations": [],
        }
    except Exception:
        # Never leave a partial snapshot that could be mistaken for a verified artifact.
        import shutil
        shutil.rmtree(output_path, ignore_errors=True)
        raise


def main() -> int:
    if len(sys.argv) != 3:
        print("Usage: snapshot-audit.py <source.sqlite> <new-output-directory>", file=sys.stderr)
        return 2
    try:
        result = create_snapshot(Path(sys.argv[1]), Path(sys.argv[2]))
        print(json.dumps(result, ensure_ascii=False, sort_keys=True))
        return 0
    except Exception as error:
        print("ERROR: " + str(error), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
