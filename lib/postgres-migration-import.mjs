import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { createReadStream } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

export const IMPORT_TABLES = [
  "products",
  "product_variants",
  "order_inquiries",
  "commerce_orders",
  "commerce_order_items",
  "payment_transactions",
  "cart_checkout_requests",
  "cart_checkout_request_items",
  "rate_limits",
  "audit_events"
];

const LINE_POSITION_TABLES = new Set(["commerce_order_items", "cart_checkout_request_items"]);

function quoteIdentifier(value) {
  if (!/^[a-z_][a-z0-9_]*$/i.test(value)) throw new Error("invalid_identifier");
  return '"' + value.replaceAll('"', '""') + '"';
}

async function sha256File(path) {
  const digest = createHash("sha256");
  for await (const chunk of createReadStream(path)) digest.update(chunk);
  return digest.digest("hex");
}

function assertDisposableTarget(databaseUrl) {
  if (process.env.NODE_ENV !== "test") throw new Error("target_environment_not_test");
  if (process.env.NEMATISPORT_MIGRATION_TARGET_CLASS !== "disposable") throw new Error("target_not_attested_disposable");
  if (process.env.NEMATISPORT_MIGRATION_ENABLE !== "1") throw new Error("migration_execution_not_enabled");
  const parsed = new URL(databaseUrl);
  if (!["127.0.0.1", "localhost", "::1"].includes(parsed.hostname)) throw new Error("target_host_not_loopback");
  const expectedDatabase = process.env.NEMATISPORT_MIGRATION_EXPECTED_DATABASE;
  if (!expectedDatabase || decodeURIComponent(parsed.pathname.replace(/^\//, "")) !== expectedDatabase) {
    throw new Error("target_database_not_allowlisted");
  }
}

function runPreflight(snapshotPath, manifestPath) {
  const script = resolve("scripts/migration-preflight.py");
  const result = spawnSync(process.env.PYTHON || "python3", [script, snapshotPath, manifestPath], {
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024
  });
  if (result.error || result.status !== 0) throw new Error("source_preflight_failed");
  const report = JSON.parse(result.stdout);
  if (report.status !== "PASS" || report.blocker_count !== 0) throw new Error("source_preflight_failed");
  return report;
}

function sourceReference(table, row, primaryKey) {
  const key = primaryKey.map((column) => row[column]);
  return createHash("sha256").update(JSON.stringify([table, key])).digest("hex").slice(0, 24);
}

function sourceColumns(database, table) {
  return database.prepare("PRAGMA table_info(" + quoteIdentifier(table) + ")").all();
}

function sourcePrimaryKey(columns) {
  return columns.filter((column) => column.pk).sort((a, b) => a.pk - b.pk).map((column) => column.name);
}

async function ensureMetadata(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS nms_migration_runs (
      run_id TEXT PRIMARY KEY,
      snapshot_sha256 TEXT NOT NULL,
      manifest_sha256 TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('running','paused','completed')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS nms_migration_checkpoints (
      run_id TEXT NOT NULL REFERENCES nms_migration_runs(run_id) ON DELETE CASCADE,
      table_name TEXT NOT NULL,
      last_key JSONB,
      processed_count BIGINT NOT NULL DEFAULT 0,
      inserted_count BIGINT NOT NULL DEFAULT 0,
      rejected_count BIGINT NOT NULL DEFAULT 0,
      batch_number BIGINT NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (status IN ('pending','running','completed')),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (run_id, table_name)
    );
    CREATE TABLE IF NOT EXISTS nms_migration_quarantine (
      run_id TEXT NOT NULL REFERENCES nms_migration_runs(run_id) ON DELETE CASCADE,
      table_name TEXT NOT NULL,
      source_ref TEXT NOT NULL,
      error_code TEXT,
      error_class TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (run_id, table_name, source_ref)
    );
  `);
}

async function verifyTargetSchema(client) {
  const result = await client.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name = ANY($1::text[])",
    [IMPORT_TABLES]
  );
  const actual = new Set(result.rows.map((row) => row.table_name));
  if (IMPORT_TABLES.some((table) => !actual.has(table))) throw new Error("target_schema_incomplete");
}

async function verifyFreshTarget(client, runId) {
  const existing = await client.query("SELECT run_id FROM nms_migration_runs WHERE run_id=$1", [runId]);
  if (existing.rowCount) return;
  for (const table of IMPORT_TABLES) {
    const result = await client.query("SELECT COUNT(*)::bigint AS count FROM " + quoteIdentifier(table));
    if (BigInt(result.rows[0].count) !== 0n) throw new Error("target_table_not_empty");
  }
}

async function initializeRun(client, runId, snapshotHash, manifestHash) {
  await client.query("BEGIN");
  try {
    const existing = await client.query(
      "SELECT snapshot_sha256,manifest_sha256 FROM nms_migration_runs WHERE run_id=$1 FOR UPDATE",
      [runId]
    );
    if (existing.rowCount) {
      if (existing.rows[0].snapshot_sha256 !== snapshotHash || existing.rows[0].manifest_sha256 !== manifestHash) {
        throw new Error("run_source_fingerprint_mismatch");
      }
      await client.query("UPDATE nms_migration_runs SET status='running',updated_at=NOW() WHERE run_id=$1", [runId]);
    } else {
      await client.query(
        "INSERT INTO nms_migration_runs(run_id,snapshot_sha256,manifest_sha256,status) VALUES($1,$2,$3,'running')",
        [runId, snapshotHash, manifestHash]
      );
      for (const table of IMPORT_TABLES) {
        await client.query(
          "INSERT INTO nms_migration_checkpoints(run_id,table_name,status) VALUES($1,$2,'pending')",
          [runId, table]
        );
      }
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

function buildSourceQuery(table, columns, primaryKey, lastKey, batchSize) {
  const selected = columns.map((column) => quoteIdentifier(column.name));
  let from = quoteIdentifier(table);
  if (LINE_POSITION_TABLES.has(table)) {
    const parent = table === "commerce_order_items" ? "order_id" : "request_id";
    selected.push(
      "ROW_NUMBER() OVER (PARTITION BY " + quoteIdentifier(parent) +
      " ORDER BY " + quoteIdentifier("created_at") + ", " + quoteIdentifier("id") +
      ") - 1 AS " + quoteIdentifier("__line_position")
    );
    from = "(SELECT " + selected.join(", ") + " FROM " + quoteIdentifier(table) + ") AS source_rows";
  }
  let sql = "SELECT * FROM " + from;
  const values = [];
  if (lastKey) {
    const tuple = primaryKey.map(quoteIdentifier).join(", ");
    sql += " WHERE (" + tuple + ") > (" + primaryKey.map(() => "?").join(", ") + ")";
    values.push(...lastKey);
  }
  sql += " ORDER BY " + primaryKey.map(quoteIdentifier).join(", ") + " LIMIT ?";
  values.push(batchSize);
  return { sql, values };
}

async function targetColumns(client, table) {
  const result = await client.query(
    "SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position",
    [table]
  );
  return result.rows.map((row) => row.column_name);
}

async function processBatch(client, source, runId, table, columns, primaryKey, checkpoint, batchSize) {
  const lastKey = checkpoint.last_key ? JSON.parse(checkpoint.last_key) : null;
  const query = buildSourceQuery(table, columns, primaryKey, lastKey, batchSize);
  const rows = source.prepare(query.sql).all(...query.values);
  if (!rows.length) {
    await client.query(
      "UPDATE nms_migration_checkpoints SET status='completed',updated_at=NOW() WHERE run_id=$1 AND table_name=$2",
      [runId, table]
    );
    return { done: true, processed: 0 };
  }

  const sourceNames = new Set(columns.map((column) => column.name));
  const target = await targetColumns(client, table);
  const missing = target.filter(
    (column) => !sourceNames.has(column) && !(column === "line_position" && LINE_POSITION_TABLES.has(table))
  );
  if (missing.length) throw new Error("target_column_mapping_incomplete");
  const destination = target.filter(
    (column) => sourceNames.has(column) || (column === "line_position" && LINE_POSITION_TABLES.has(table))
  );
  if (!destination.length) throw new Error("target_column_mapping_incomplete");

  const quotedColumns = destination.map(quoteIdentifier).join(", ");
  const placeholders = destination.map((_, index) => "$" + (index + 1)).join(", ");
  const insertSql = "INSERT INTO " + quoteIdentifier(table) + " (" + quotedColumns + ") VALUES (" + placeholders + ")";

  let inserted = 0;
  let rejected = 0;
  const finalKey = rows[rows.length - 1];
  const nextKey = primaryKey.map((column) => finalKey[column]);

  await client.query("BEGIN");
  try {
    for (const row of rows) {
      const values = destination.map((column) => column === "line_position" ? row.__line_position : row[column]);
      const reference = sourceReference(table, row, primaryKey);
      await client.query("SAVEPOINT nms_row");
      try {
        await client.query(insertSql, values);
        await client.query("RELEASE SAVEPOINT nms_row");
        inserted += 1;
      } catch (error) {
        await client.query("ROLLBACK TO SAVEPOINT nms_row");
        await client.query("RELEASE SAVEPOINT nms_row");
        const code = typeof error.code === "string" && /^[0-9A-Z]{5}$/.test(error.code) ? error.code : null;
        const errorClass = error.name === "error" ? "database_constraint_or_type_error" : "database_write_error";
        await client.query(
          "INSERT INTO nms_migration_quarantine(run_id,table_name,source_ref,error_code,error_class) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
          [runId, table, reference, code, errorClass]
        );
        rejected += 1;
      }
    }

    const processed = rows.length;
    const complete = rows.length < batchSize;
    await client.query(
      `UPDATE nms_migration_checkpoints
       SET last_key=$3::jsonb,processed_count=processed_count+$4,
           inserted_count=inserted_count+$5,rejected_count=rejected_count+$6,
           batch_number=batch_number+1,status=$7,updated_at=NOW()
       WHERE run_id=$1 AND table_name=$2`,
      [runId, table, JSON.stringify(nextKey), processed, inserted, rejected, complete ? "completed" : "running"]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
  return { done: rows.length < batchSize, processed: rows.length };
}

export async function runMigrationImport({
  pool, snapshotPath, manifestPath, runId, batchSize = 250, maxBatches = Number.POSITIVE_INFINITY,
  databaseUrl = process.env.DATABASE_URL
}) {
  if (!pool || typeof pool.connect !== "function") throw new Error("postgres_pool_required");
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,79}$/.test(runId || "")) throw new Error("invalid_run_id");
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 5000) throw new Error("invalid_batch_size");
  assertDisposableTarget(databaseUrl);

  const snapshot = resolve(snapshotPath);
  const manifest = resolve(manifestPath);
  const snapshotHash = await sha256File(snapshot);
  const manifestHash = await sha256File(manifest);
  const preflight = runPreflight(snapshot, manifest);
  if (preflight.source_snapshot_sha256 !== snapshotHash) throw new Error("preflight_snapshot_fingerprint_mismatch");

  const client = await pool.connect();
  let source;
  let lockAcquired = false;
  let batches = 0;
  try {
    await client.query("SELECT pg_advisory_lock(hashtextextended($1,0))", [runId]);
    lockAcquired = true;
    source = new DatabaseSync(snapshot, { readOnly: true });
    source.exec("BEGIN");
    source.prepare("SELECT COUNT(*) AS count FROM sqlite_master").get();
    if (await sha256File(snapshot) !== snapshotHash || await sha256File(manifest) !== manifestHash) {
      throw new Error("source_artifact_changed_during_preflight");
    }
    await ensureMetadata(client);
    await verifyTargetSchema(client);
    await verifyFreshTarget(client, runId);
    await initializeRun(client, runId, snapshotHash, manifestHash);

    for (const table of IMPORT_TABLES) {
      const checkpointResult = await client.query(
        "SELECT last_key::text,status FROM nms_migration_checkpoints WHERE run_id=$1 AND table_name=$2",
        [runId, table]
      );
      const checkpoint = checkpointResult.rows[0];
      if (!checkpoint) throw new Error("checkpoint_missing");
      if (checkpoint.status === "completed") continue;
      const columns = sourceColumns(source, table);
      const primaryKey = sourcePrimaryKey(columns);
      if (!primaryKey.length) throw new Error("source_primary_key_missing");
      let done = false;
      while (!done) {
        if (batches >= maxBatches) {
          await client.query("UPDATE nms_migration_runs SET status='paused',updated_at=NOW() WHERE run_id=$1", [runId]);
          return { status: "PAUSED", runId, batches };
        }
        const current = await client.query(
          "SELECT last_key::text,status FROM nms_migration_checkpoints WHERE run_id=$1 AND table_name=$2",
          [runId, table]
        );
        const result = await processBatch(client, source, runId, table, columns, primaryKey, current.rows[0], batchSize);
        done = result.done;
        batches += result.processed > 0 ? 1 : 0;
      }
    }
    await client.query("UPDATE nms_migration_runs SET status='completed',updated_at=NOW() WHERE run_id=$1", [runId]);
    const summary = await client.query(
      "SELECT table_name,processed_count,inserted_count,rejected_count,status FROM nms_migration_checkpoints WHERE run_id=$1 ORDER BY table_name",
      [runId]
    );
    return { status: "COMPLETED", runId, batches, tables: summary.rows };
  } catch (error) {
    throw error;
  } finally {
    if (source) source.close();
    try {
      if (lockAcquired) await client.query("SELECT pg_advisory_unlock(hashtextextended($1,0))", [runId]);
    } finally {
      client.release();
    }
  }
}
