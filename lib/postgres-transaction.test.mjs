import test from "node:test";
import assert from "node:assert/strict";
import { withPostgresTransaction } from "./postgres-transaction.mjs";

function createClient(options = {}) {
  const calls = [];
  const client = {
    async query(statement) {
      calls.push(statement);
      if (options.failOn === statement) throw options.error ?? new Error(`query_failed:${statement}`);
      return { rows: [] };
    },
    release() {
      calls.push("RELEASE");
      if (options.releaseError) throw options.releaseError;
    }
  };
  return { client, calls };
}

function createPool(client, options = {}) {
  let connectCount = 0;
  return {
    pool: {
      async connect() {
        connectCount += 1;
        if (options.connectError) throw options.connectError;
        return client;
      }
    },
    getConnectCount: () => connectCount
  };
}

test("commits work on one checked-out client and releases it", async () => {
  const { client, calls } = createClient();
  const { pool, getConnectCount } = createPool(client);
  const result = await withPostgresTransaction(pool, async (tx) => {
    await tx.query("UPDATE products SET status = $1", ["active"]);
    return "committed";
  });
  assert.equal(result, "committed");
  assert.equal(getConnectCount(), 1);
  assert.deepEqual(calls, ["BEGIN", "UPDATE products SET status = $1", "COMMIT", "RELEASE"]);
});

test("rolls back after operation failure and rethrows the original error", async () => {
  const { client, calls } = createClient();
  const { pool } = createPool(client);
  const failure = new Error("domain_operation_failed");
  await assert.rejects(
    withPostgresTransaction(pool, async () => { throw failure; }),
    (error) => error === failure
  );
  assert.deepEqual(calls, ["BEGIN", "ROLLBACK", "RELEASE"]);
});

test("does not issue rollback when BEGIN itself fails", async () => {
  const failure = new Error("begin_failed");
  const { client, calls } = createClient({ failOn: "BEGIN", error: failure });
  const { pool } = createPool(client);
  await assert.rejects(withPostgresTransaction(pool, async () => "unused"), (error) => error === failure);
  assert.deepEqual(calls, ["BEGIN", "RELEASE"]);
});

test("attempts rollback when COMMIT fails and preserves the commit error", async () => {
  const failure = new Error("commit_failed");
  const { client, calls } = createClient({ failOn: "COMMIT", error: failure });
  const { pool } = createPool(client);
  await assert.rejects(withPostgresTransaction(pool, async () => "result"), (error) => error === failure);
  assert.deepEqual(calls, ["BEGIN", "COMMIT", "ROLLBACK", "RELEASE"]);
});

test("reports both operation and rollback failures without losing the original cause", async () => {
  const rollbackFailure = new Error("rollback_failed");
  const { client, calls } = createClient({ failOn: "ROLLBACK", error: rollbackFailure });
  const { pool } = createPool(client);
  const operationFailure = new Error("operation_failed");
  await assert.rejects(
    withPostgresTransaction(pool, async () => { throw operationFailure; }),
    (error) => error instanceof AggregateError &&
      error.cause === operationFailure &&
      error.errors.includes(operationFailure) &&
      error.errors.includes(rollbackFailure)
  );
  assert.deepEqual(calls, ["BEGIN", "ROLLBACK", "RELEASE"]);
});

test("does not acquire a connection when the pool contract is invalid", async () => {
  await assert.rejects(withPostgresTransaction({}, async () => null), /postgres_pool_invalid/);
});

test("rejects a missing operation before acquiring a connection", async () => {
  const { client, calls } = createClient();
  const { pool, getConnectCount } = createPool(client);
  await assert.rejects(withPostgresTransaction(pool, null), /postgres_transaction_operation_invalid/);
  assert.equal(getConnectCount(), 0);
  assert.deepEqual(calls, []);
});

test("propagates connection acquisition failure without attempting a transaction", async () => {
  const failure = new Error("pool_unavailable");
  const { client, calls } = createClient();
  const { pool, getConnectCount } = createPool(client, { connectError: failure });
  await assert.rejects(withPostgresTransaction(pool, async () => null), (error) => error === failure);
  assert.equal(getConnectCount(), 1);
  assert.deepEqual(calls, []);
});
