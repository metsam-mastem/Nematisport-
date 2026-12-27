import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { runMigrationImport } from "../lib/postgres-migration-import.mjs";

const runtimeEnv = {
  NODE_ENV: process.env.NODE_ENV,
  NEMATISPORT_MIGRATION_TARGET_CLASS: process.env.NEMATISPORT_MIGRATION_TARGET_CLASS,
  NEMATISPORT_MIGRATION_ENABLE: process.env.NEMATISPORT_MIGRATION_ENABLE,
  NEMATISPORT_MIGRATION_EXPECTED_DATABASE: process.env.NEMATISPORT_MIGRATION_EXPECTED_DATABASE
};
process.env.NODE_ENV = "test";
process.env.NEMATISPORT_MIGRATION_TARGET_CLASS = "disposable";
process.env.NEMATISPORT_MIGRATION_ENABLE = "1";
process.env.NEMATISPORT_MIGRATION_EXPECTED_DATABASE = "nematisport";

const root = mkdtempSync(join(tmpdir(), "nematisport-import-"));
const sourcePath = join(root, "source.sqlite");
const snapshotDir = join(root, "snapshot");
const changedSnapshotDir = join(root, "snapshot-changed");
const runId = "ci-import-" + randomUUID();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });

function createSource() {
  const db = new DatabaseSync(sourcePath);
  db.exec(`
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS order_inquiries (
      id TEXT PRIMARY KEY, customer_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT,
      inquiry_type TEXT NOT NULL, quantity INTEGER NOT NULL, details TEXT NOT NULL,
      customer_user_id TEXT, scope_id TEXT, manager_note TEXT, updated_by TEXT, updated_at TEXT,
      status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL
    );
  `);
  db.close();
  const initializer = spawnSync(process.execPath, ["--input-type=module", "-e",
    "import {openLocalDatabase,closeLocalDatabase} from './lib/local-db.mjs';const p=process.argv[1];openLocalDatabase(p);closeLocalDatabase(p);",
    sourcePath], { encoding: "utf8" });
  assert.equal(initializer.status, 0, initializer.stderr);
  const connection = new DatabaseSync(sourcePath);
  const now = "2026-12-27T10:00:00+00:00";
  connection.prepare(
    "INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)"
  ).run("p-1", "product-1", "محصول", "Product", "apparel", "active", now);
  connection.prepare(
    "INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)"
  ).run("v-1", "p-1", "SKU-1", 10000, 4, 1);
  connection.prepare(
    "INSERT INTO commerce_orders(id,order_number,idempotency_key,customer_name,phone,subtotal_toman,shipping_toman,total_toman,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)"
  ).run("o-1", "ORDER-1", "order-key-1", "Test Customer", "+10000000000", 20000, 0, 20000, "pending_payment", now);
  connection.prepare(
    "INSERT INTO commerce_order_items(id,order_id,variant_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at) VALUES(?,?,?,?,?,?,?,?)"
  ).run("oi-z", "o-1", "v-1", "Product", 10000, 1, 10000, "2026-12-27T10:01:00+00:00");
  connection.prepare(
    "INSERT INTO commerce_order_items(id,order_id,variant_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at) VALUES(?,?,?,?,?,?,?,?)"
  ).run("oi-a", "o-1", "v-1", "Product", 10000, 1, 10000, "2026-12-27T10:02:00+00:00");
  connection.prepare(
    "INSERT INTO payment_transactions(id,order_id,provider,amount_toman,status,idempotency_key,created_at) VALUES(?,?,?,?,?,?,?)"
  ).run("pay-1", "o-1", "manual", 20000, "initiated", "payment-key-1", now);
  connection.prepare(
    "INSERT INTO cart_checkout_requests(id,request_number,idempotency_key,customer_name,phone,subtotal_toman,status,created_at) VALUES(?,?,?,?,?,?,?,?)"
  ).run("r-1", "REQ-1", "request-key-1", "Test Customer", "+10000000000", 10000, "pending_confirmation", now);
  connection.prepare(
    "INSERT INTO cart_checkout_request_items(id,request_id,variant_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at) VALUES(?,?,?,?,?,?,?,?)"
  ).run("ri-1", "r-1", "v-1", "Product", 10000, 1, 10000, now);
  connection.prepare(
    "INSERT INTO rate_limits(scope,key_hash,count,reset_at) VALUES(?,?,?,?)"
  ).run("public", "hash-1", 2, 1798368000000);
  connection.prepare(
    "INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)"
  ).run("audit-1", "order.created", "commerce_order", "o-1", '{"source":"ci"}', now);
  connection.prepare(
    "INSERT INTO order_inquiries(id,customer_name,phone,inquiry_type,quantity,details,status,created_at) VALUES(?,?,?,?,?,?,?,?)"
  ).run("inq-valid", "Test Customer", "+10000000000", "apparel_custom", 1, "Valid inquiry fixture", "pending", now);
  connection.prepare(
    "INSERT INTO order_inquiries(id,customer_name,phone,inquiry_type,quantity,details,status,created_at) VALUES(?,?,?,?,?,?,?,?)"
  ).run("inq-invalid", "Test Customer", "+10000000000", "unsupported_type", 1, "Rejected inquiry fixture", "pending", now);
  connection.close();
}

function createSnapshot(outputDirectory) {
  const result = spawnSync("python3", ["scripts/snapshot-audit.py", sourcePath, outputDirectory], {
    encoding: "utf8"
  });
  assert.equal(result.status, 0, result.stderr);
  return {
    snapshotPath: join(outputDirectory, "snapshot.sqlite"),
    manifestPath: join(outputDirectory, "manifest.json")
  };
}

try {
  assert.ok(process.env.DATABASE_URL, "DATABASE_URL is required");
  createSource();
  const initial = createSnapshot(snapshotDir);
  const paused = await runMigrationImport({
    pool, ...initial, runId, batchSize: 1, maxBatches: 1
  });
  assert.equal(paused.status, "PAUSED");
  assert.equal(paused.batches, 1);

  const completed = await runMigrationImport({
    pool, ...initial, runId, batchSize: 1
  });
  assert.equal(completed.status, "COMPLETED");
  assert.ok(completed.tables.every((table) => table.status === "completed"));

  const products = await pool.query("SELECT id FROM products WHERE id='p-1'");
  assert.equal(products.rowCount, 1);
  const positions = await pool.query(
    "SELECT id,line_position FROM commerce_order_items WHERE order_id='o-1' ORDER BY id"
  );
  assert.deepEqual(positions.rows, [
    { id: "oi-a", line_position: 1 },
    { id: "oi-z", line_position: 0 }
  ]);

  const quarantine = await pool.query(
    "SELECT table_name,error_code,error_class FROM nms_migration_quarantine WHERE run_id=$1",
    [runId]
  );
  assert.equal(quarantine.rowCount, 1);
  assert.equal(quarantine.rows[0].table_name, "order_inquiries");
  assert.equal(quarantine.rows[0].error_code, "23514");
  assert.equal(quarantine.rows[0].error_class, "database_constraint_or_type_error");

  const checkpoint = await pool.query(
    "SELECT processed_count,inserted_count,rejected_count FROM nms_migration_checkpoints WHERE run_id=$1 AND table_name='order_inquiries'",
    [runId]
  );
  assert.equal(Number(checkpoint.rows[0].processed_count), 2);
  assert.equal(Number(checkpoint.rows[0].inserted_count), 1);
  assert.equal(Number(checkpoint.rows[0].rejected_count), 1);

  const source = new DatabaseSync(sourcePath);
  source.prepare(
    "INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)"
  ).run("p-2", "product-2", "محصول دوم", "Product 2", "apparel", "draft", "2026-12-28T10:00:00+00:00");
  source.close();
  const changed = createSnapshot(changedSnapshotDir);
  await assert.rejects(
    runMigrationImport({ pool, ...changed, runId, batchSize: 1 }),
    /run_source_fingerprint_mismatch/
  );

  process.stdout.write(JSON.stringify({
    status: "PASS",
    checkpoint_resume: "PASS",
    immutable_source_fingerprint: "PASS",
    bounded_batch_size: 1,
    derived_line_positions_across_batches: "PASS",
    quarantine_without_source_values: "PASS",
    source_tables: 10
  }) + "\n");
} finally {
  await pool.end();
  rmSync(root, { recursive: true, force: true });
  for (const [key, value] of Object.entries(runtimeEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}
