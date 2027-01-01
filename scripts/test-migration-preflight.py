#!/usr/bin/env python3
"""Integration tests for the SQLite-to-PostgreSQL migration preflight."""
import json
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT_AUDIT = ROOT / "scripts" / "snapshot-audit.py"
PREFLIGHT = ROOT / "scripts" / "migration-preflight.py"


class MigrationPreflightTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="nematisport-preflight-")
        self.root = Path(self.temp.name)
        self.source = self.root / "source.sqlite"
        node = (
            "import {openLocalDatabase,closeLocalDatabase} from './lib/local-db.mjs';"
            "const {initializeAiReceptionistSchema}=await import('./lib/ai-receptionist/store.mjs');"
            "const p=process.argv[1];initializeAiReceptionistSchema(openLocalDatabase(p));closeLocalDatabase(p);"
        )
        created = subprocess.run(
            ["node", "--input-type=module", "-e", node, str(self.source)],
            cwd=ROOT, text=True, capture_output=True, check=False
        )
        self.assertEqual(created.returncode, 0, created.stderr)
        self.connection = sqlite3.connect(self.source)
        self.connection.execute("PRAGMA foreign_keys=ON")
        self.seed_valid_data()

    def tearDown(self):
        self.connection.close()
        self.temp.cleanup()

    def seed_valid_data(self):
        c = self.connection
        c.execute(
            "INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)",
            ("p-1", "shirt-1", "پیراهن", "Shirt", "apparel", "active", "2026-12-27T10:00:00+00:00")
        )
        c.execute(
            "INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)",
            ("v-1", "p-1", "SKU-1", 10000, 20, 1)
        )
        c.execute(
            """INSERT INTO commerce_orders
            (id,order_number,idempotency_key,customer_name,phone,subtotal_toman,shipping_toman,total_toman,status,created_at)
            VALUES(?,?,?,?,?,?,?,?,?,?)""",
            ("o-1", "NS-1", "idem-order-1", "Customer", "09120000000", 20000, 0, 20000,
             "pending_payment", "2026-12-27T10:10:00+00:00")
        )
        c.executemany(
            """INSERT INTO commerce_order_items
            (id,order_id,variant_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at)
            VALUES(?,?,?,?,?,?,?,?)""",
            [
                ("oi-2", "o-1", "v-1", "Shirt", 10000, 1, 10000, "2026-12-27T10:12:00+00:00"),
                ("oi-1", "o-1", "v-1", "Shirt", 10000, 1, 10000, "2026-12-27T10:11:00+00:00"),
            ]
        )
        c.execute(
            """INSERT INTO payment_transactions
            (id,order_id,provider,amount_toman,status,idempotency_key,created_at)
            VALUES(?,?,?,?,?,?,?)""",
            ("pay-1", "o-1", "manual", 20000, "initiated", "idem-pay-1", "2026-12-27T10:13:00+00:00")
        )
        c.execute(
            "INSERT INTO rate_limits(scope,key_hash,count,reset_at) VALUES(?,?,?,?)",
            ("public", "hash", 1, 1798368000000)
        )
        c.execute(
            "INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)",
            ("a-1", "order.created", "commerce_order", "o-1", '{"source":"test"}', "2026-12-27T10:14:00+00:00")
        )
        c.execute(
            """INSERT INTO cart_checkout_requests
            (id,request_number,idempotency_key,customer_name,phone,subtotal_toman,status,created_at)
            VALUES(?,?,?,?,?,?,?,?)""",
            ("r-1", "REQ-1", "idem-request-1", "Customer", "09120000000", 10000,
             "pending_confirmation", "2026-12-27T10:15:00+00:00")
        )
        c.execute(
            """INSERT INTO cart_checkout_request_items
            (id,request_id,variant_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at)
            VALUES(?,?,?,?,?,?,?,?)""",
            ("ri-1", "r-1", "v-1", "Shirt", 10000, 1, 10000, "2026-12-27T10:16:00+00:00")
        )
        c.execute(
            """INSERT INTO order_inquiries
            (id,customer_name,phone,inquiry_type,quantity,details,status,created_at)
            VALUES(?,?,?,?,?,?,?,?)""",
            ("inq-1", "Customer", "09120000000", "apparel_custom", 1,
             "Need a custom shirt", "pending", "2026-12-27T10:17:00+00:00")
        )
        c.commit()

    def create_snapshot(self):
        output = self.root / "snapshot-output"
        result = subprocess.run(
            [sys.executable, str(SNAPSHOT_AUDIT), str(self.source), str(output)],
            text=True, capture_output=True, check=False
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        return output / "snapshot.sqlite", output / "manifest.json"

    def run_preflight(self):
        snapshot, manifest = self.create_snapshot()
        result = subprocess.run(
            [sys.executable, str(PREFLIGHT), str(snapshot), str(manifest)],
            text=True, capture_output=True, check=False
        )
        report = json.loads(result.stdout) if result.stdout else {}
        return result, report

    def test_accepts_valid_snapshot_and_derives_deterministic_line_positions(self):
        result, report = self.run_preflight()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(report["status"], "PASS")
        self.assertEqual(report["blocker_count"], 0)
        self.assertEqual(report["tables"]["products"]["row_count"], 1)
        self.assertEqual(report["tables"]["commerce_order_items"]["row_count"], 2)
        self.assertEqual(report["derived_columns"]["commerce_order_items.line_position"]["rows"], 2)
        self.assertEqual(
            report["derived_columns"]["commerce_order_items.line_position"]["strategy"],
            "ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY created_at, id) - 1"
        )
        self.assertNotIn("09120000000", result.stdout)
        self.assertNotIn("Customer", result.stdout)

    def test_rejects_invalid_json_for_jsonb_target(self):
        self.connection.execute("UPDATE audit_events SET payload_json='not-json'")
        self.connection.commit()
        result, report = self.run_preflight()
        self.assertEqual(result.returncode, 1)
        self.assertEqual(report["status"], "FAIL")
        self.assertIn("invalid_jsonb_value", {issue["code"] for issue in report["issues"]})

    def test_rejects_timezone_naive_timestamps(self):
        self.connection.execute("UPDATE products SET created_at='2026-12-27 10:00:00'")
        self.connection.commit()
        result, report = self.run_preflight()
        self.assertEqual(result.returncode, 1)
        self.assertIn("timestamp_timezone_missing", {issue["code"] for issue in report["issues"]})

    def test_rejects_non_integer_values_for_bigint_target(self):
        self.connection.execute("UPDATE product_variants SET price_toman=10000.5")
        self.connection.commit()
        result, report = self.run_preflight()
        self.assertEqual(result.returncode, 1)
        self.assertIn("integer_storage_type_mismatch", {issue["code"] for issue in report["issues"]})

    def test_rejects_snapshot_manifest_checksum_mismatch(self):
        snapshot, manifest = self.create_snapshot()
        with snapshot.open("ab") as stream:
            stream.write(b"tamper")
        result = subprocess.run(
            [sys.executable, str(PREFLIGHT), str(snapshot), str(manifest)],
            text=True, capture_output=True, check=False
        )
        self.assertEqual(result.returncode, 1)
        report = json.loads(result.stdout)
        self.assertIn("snapshot_checksum_mismatch", {issue["code"] for issue in report["issues"]})


    def test_rejects_binary_storage_for_text_target(self):
        self.connection.execute("UPDATE products SET name_en=CAST(X'5368697274' AS BLOB)")
        self.connection.commit()
        result, report = self.run_preflight()
        self.assertEqual(result.returncode, 1)
        self.assertIn("text_storage_type_mismatch", {issue["code"] for issue in report["issues"]})

    def test_rejects_duplicate_json_object_keys(self):
        self.connection.execute(
            "UPDATE audit_events SET payload_json=?",
            ('{"source":"first","source":"second"}',)
        )
        self.connection.commit()
        result, report = self.run_preflight()
        self.assertEqual(result.returncode, 1)
        self.assertIn("invalid_jsonb_value", {issue["code"] for issue in report["issues"]})

    def test_rejects_nul_inside_jsonb_string(self):
        self.connection.execute(
            "UPDATE audit_events SET payload_json=?",
            (r'{"source":"\u0000"}',)
        )
        self.connection.commit()
        result, report = self.run_preflight()
        self.assertEqual(result.returncode, 1)
        self.assertIn("jsonb_nul_character_invalid", {issue["code"] for issue in report["issues"]})

    def test_streams_large_table_and_reports_exact_row_count(self):
        self.connection.executemany(
            "INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)",
            [
                (f"p-{index}", f"slug-{index}", "محصول", f"Product {index}", "apparel", "draft",
                 "2026-12-27T10:00:00+00:00")
                for index in range(2, 2002)
            ]
        )
        self.connection.commit()
        result, report = self.run_preflight()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(report["tables"]["products"]["row_count"], 2001)



if __name__ == "__main__":
    unittest.main(verbosity=2)
