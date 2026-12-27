#!/usr/bin/env python3
"""Integration tests for the SQLite snapshot audit CLI."""
import hashlib
import json
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "snapshot-audit.py"


class SnapshotAuditTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="nematisport-snapshot-test-")
        self.root = Path(self.temp.name)
        self.source = self.root / "source.sqlite"
        connection = sqlite3.connect(self.source)
        connection.execute("PRAGMA journal_mode=WAL")
        connection.executescript("""
            CREATE TABLE customers (
              id TEXT PRIMARY KEY,
              full_name TEXT NOT NULL,
              created_at TEXT NOT NULL
            );
            CREATE TABLE orders (
              id TEXT PRIMARY KEY,
              customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
              total_toman INTEGER NOT NULL CHECK(total_toman >= 0)
            );
            CREATE INDEX orders_customer_idx ON orders(customer_id);
        """)
        connection.execute(
            "INSERT INTO customers VALUES(?,?,?)",
            ("c-1", "PRIVATE CUSTOMER NAME", "2026-12-27T12:00:00Z")
        )
        connection.execute("INSERT INTO orders VALUES(?,?,?)", ("o-1", "c-1", 125000))
        connection.commit()
        self.connection = connection

    def tearDown(self):
        self.connection.close()
        self.temp.cleanup()

    def run_audit(self, output):
        return subprocess.run(
            [sys.executable, str(SCRIPT), str(self.source), str(output)],
            text=True, capture_output=True, check=False
        )

    def test_creates_consistent_snapshot_and_manifest_without_row_data(self):
        output = self.root / "audit"
        result = self.run_audit(output)
        self.assertEqual(result.returncode, 0, result.stderr)
        summary = json.loads(result.stdout)
        snapshot = output / "snapshot.sqlite"
        manifest_path = output / "manifest.json"
        self.assertTrue(snapshot.is_file())
        self.assertTrue(manifest_path.is_file())
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        self.assertEqual(manifest["integrity_check"], "ok")
        self.assertEqual(manifest["foreign_key_violations"], [])
        self.assertEqual(manifest["table_count"], 2)
        self.assertEqual(manifest["tables"]["customers"]["row_count"], 1)
        self.assertEqual(manifest["tables"]["orders"]["row_count"], 1)
        self.assertEqual(summary["snapshot_sha256"], hashlib.sha256(snapshot.read_bytes()).hexdigest())
        self.assertNotIn("PRIVATE CUSTOMER NAME", manifest_path.read_text(encoding="utf-8"))
        self.assertEqual(summary["status"], "PASS")

    def test_content_and_schema_fingerprints_are_repeatable(self):
        first = self.root / "first"
        second = self.root / "second"
        a = self.run_audit(first)
        b = self.run_audit(second)
        self.assertEqual(a.returncode, 0, a.stderr)
        self.assertEqual(b.returncode, 0, b.stderr)
        ma = json.loads((first / "manifest.json").read_text())
        mb = json.loads((second / "manifest.json").read_text())
        self.assertEqual(ma["schema_sha256"], mb["schema_sha256"])
        self.assertEqual(ma["content_sha256"], mb["content_sha256"])
        self.assertEqual(
            {k: v["content_sha256"] for k, v in ma["tables"].items()},
            {k: v["content_sha256"] for k, v in mb["tables"].items()}
        )

    def test_includes_committed_wal_data(self):
        self.connection.execute(
            "INSERT INTO customers VALUES(?,?,?)",
            ("c-2", "SECOND PRIVATE NAME", "2026-12-27T13:00:00Z")
        )
        self.connection.commit()
        output = self.root / "wal-audit"
        result = self.run_audit(output)
        self.assertEqual(result.returncode, 0, result.stderr)
        manifest = json.loads((output / "manifest.json").read_text())
        self.assertEqual(manifest["tables"]["customers"]["row_count"], 2)
        self.assertNotIn("SECOND PRIVATE NAME", (output / "manifest.json").read_text())

    def test_refuses_to_overwrite_existing_output(self):
        output = self.root / "existing"
        output.mkdir()
        marker = output / "keep.txt"
        marker.write_text("preserve")
        result = self.run_audit(output)
        self.assertNotEqual(result.returncode, 0)
        self.assertTrue(marker.exists())
        self.assertEqual(marker.read_text(), "preserve")

    def test_rejects_missing_source_database(self):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), str(self.root / "missing.sqlite"), str(self.root / "missing-out")],
            text=True, capture_output=True, check=False
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse((self.root / "missing-out").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
