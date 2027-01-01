import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  getPostgresPool,
  closePostgresPool,
  getPostgresPoolStats
} from "../lib/postgres-runtime.mjs";
import { withPostgresTransaction } from "../lib/postgres-transaction.mjs";
import { createCatalogImportQueueEntry, listCatalogImportQueue, transitionCatalogImportQueueEntry } from "../lib/catalog-import-queue-store.mjs";

const runtime = {};
const idleErrors = [];
const pool = getPostgresPool({
  runtime,
  onIdleError: (metadata) => idleErrors.push(metadata)
});

try {
  const versionResult = await pool.query("SHOW server_version_num");
  const serverVersion = Number(versionResult.rows[0]?.server_version_num);
  assert.ok(Number.isInteger(serverVersion) && serverVersion >= 150000, "PostgreSQL 15+ is required");

  const committedCount = await withPostgresTransaction(pool, async (client) => {
    await client.query(
      "CREATE TEMP TABLE nematisport_transaction_probe (id INTEGER PRIMARY KEY) ON COMMIT PRESERVE ROWS"
    );
    await client.query("INSERT INTO nematisport_transaction_probe (id) VALUES ($1)", [1]);
    const result = await client.query("SELECT COUNT(*)::INTEGER AS count FROM nematisport_transaction_probe");
    return result.rows[0].count;
  });
  assert.equal(committedCount, 1);

  const forcedRollback = new Error("expected_transaction_rollback");
  await assert.rejects(
    withPostgresTransaction(pool, async (client) => {
      await client.query("INSERT INTO nematisport_transaction_probe (id) VALUES ($1)", [2]);
      throw forcedRollback;
    }),
    (error) => error === forcedRollback
  );

  const finalCount = await withPostgresTransaction(pool, async (client) => {
    const result = await client.query("SELECT COUNT(*)::INTEGER AS count FROM nematisport_transaction_probe");
    return result.rows[0].count;
  });
  assert.equal(finalCount, 1, "rolled-back writes must not persist");

  const queueEnv = { ...process.env, NEMATISPORT_PERSISTENCE: "postgres" };
  const queueDraft = { code: "CI-" + randomUUID(), title: "PostgreSQL persistence probe" };
  const queueManifest = { source: "ci-fixture", files: [] };
  const queueSourceRef = "ci://catalog/" + randomUUID();
  const queued = await createCatalogImportQueueEntry(queueDraft, queueManifest, {
    env: queueEnv, pool, actorId: "ci:postgres-runtime", sourceRef: queueSourceRef
  });
  assert.equal(queued.created, true);
  assert.equal(queued.item.state, "imported");
  const duplicateQueue = await createCatalogImportQueueEntry(queueDraft, queueManifest, {
    env: queueEnv, pool, actorId: "ci:postgres-runtime", sourceRef: queueSourceRef
  });
  assert.equal(duplicateQueue.created, false);
  assert.equal(duplicateQueue.item.id, queued.item.id);
  const transitioned = await transitionCatalogImportQueueEntry(queued.item.id, "needs_review", {
    env: queueEnv, pool, actorId: "ci:postgres-runtime", expectedRevision: 1
  });
  assert.equal(transitioned.state, "needs_review");
  assert.equal(transitioned.revision, 2);
  const queueRows = await listCatalogImportQueue({ env: queueEnv, pool });
  assert.ok(queueRows.some((item) => item.id === queued.item.id));
  await assert.rejects(
    pool.query("UPDATE catalog_import_queue_events SET note='tampered' WHERE queue_id=$1", [queued.item.id]),
    /catalog_import_event_immutable/
  );
  const queueEventCount = await pool.query(
    "SELECT COUNT(*)::INTEGER AS count FROM catalog_import_queue_events WHERE queue_id=$1",
    [queued.item.id]
  );
  assert.equal(queueEventCount.rows[0].count, 2);

  const stats = getPostgresPoolStats(pool);
  assert.equal(stats.totalCount, 1);
  assert.equal(stats.idleCount, 1);
  assert.equal(stats.waitingCount, 0);
  assert.deepEqual(idleErrors, []);

  process.stdout.write(JSON.stringify({
    status: "PASS",
    postgresMajor: Math.floor(serverVersion / 10000),
    transactionCommit: "PASS",
    transactionRollback: "PASS",
    poolStats: stats
  }) + "\n");
} finally {
  await closePostgresPool(runtime);
}
