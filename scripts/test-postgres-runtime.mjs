import assert from "node:assert/strict";
import {
  getPostgresPool,
  closePostgresPool,
  getPostgresPoolStats
} from "../lib/postgres-runtime.mjs";
import { withPostgresTransaction } from "../lib/postgres-transaction.mjs";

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
