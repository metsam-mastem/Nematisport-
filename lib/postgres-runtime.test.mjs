import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import {
  getPostgresPool,
  closePostgresPool,
  getPostgresPoolStats
} from "./postgres-runtime.mjs";

const env = {
  NODE_ENV: "test",
  DATABASE_URL: "postgresql://nematisport:postgres@127.0.0.1:5432/nematisport",
  PG_SSL_MODE: "disable",
  PG_POOL_MAX: "1"
};

test("creates a real node-postgres Pool without opening a connection", async () => {
  const runtime = {};
  const pool = getPostgresPool({ env, runtime, onIdleError: () => {} });
  assert.ok(pool instanceof pg.Pool);
  assert.equal(pool.options.max, 1);
  assert.deepEqual(getPostgresPoolStats(pool), {
    totalCount: 0,
    idleCount: 0,
    waitingCount: 0
  });
  assert.equal(await closePostgresPool(runtime), true);
});

test("reuses and then closes the actual Pool instance", async () => {
  const runtime = {};
  const options = { env, runtime, onIdleError: () => {} };
  const first = getPostgresPool(options);
  const second = getPostgresPool(options);
  assert.equal(first, second);
  assert.equal(await closePostgresPool(runtime), true);
  assert.equal(await closePostgresPool(runtime), false);
});

test("requires explicit idle-client error handling", () => {
  assert.throws(() => getPostgresPool({ env, runtime: {} }), /postgres_idle_error_handler_required/);
});

test("rejects unsafe database configuration before creating a Pool", () => {
  assert.throws(() => getPostgresPool({
    env: { ...env, NODE_ENV: "production", PG_SSL_MODE: "disable" },
    runtime: {},
    onIdleError: () => {}
  }), /production_requires_verified_tls/);
});
