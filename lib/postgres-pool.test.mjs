import test from "node:test";
import assert from "node:assert/strict";
import {
  createPostgresPool,
  closePostgresPool,
  getPostgresPoolStats
} from "./postgres-pool.mjs";

class FakePool {
  constructor(config) {
    this.config = config;
    this.listeners = new Map();
    this.endCount = 0;
    this.totalCount = 4;
    this.idleCount = 2;
    this.waitingCount = 1;
  }

  on(event, handler) {
    this.listeners.set(event, handler);
    return this;
  }

  async end() {
    this.endCount += 1;
  }

  emit(event, value) {
    this.listeners.get(event)?.(value);
  }
}

function createOptions(runtime = {}) {
  return {
    runtime,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: "postgres://user:secret@127.0.0.1:5432/nematisport"
    },
    onIdleError: () => {}
  };
}

test("creates a bounded pool from validated PostgreSQL configuration", () => {
  const runtime = {};
  const pool = createPostgresPool(FakePool, createOptions(runtime));
  assert.equal(pool.config.connectionString, "postgres://user:secret@127.0.0.1:5432/nematisport");
  assert.equal(pool.config.max, 5);
  assert.equal(pool.config.ssl, false);
});

test("registers an idle-client error listener with sanitized metadata only", () => {
  const runtime = {};
  const events = [];
  const pool = createPostgresPool(FakePool, {
    ...createOptions(runtime),
    onIdleError: (event) => events.push(event)
  });
  const rawError = Object.assign(new Error("contains SQL and secret"), { code: "57P01", query: "SELECT secret" });
  pool.emit("error", rawError);
  assert.deepEqual(events, [{ code: "57P01", name: "Error" }]);
  assert.equal(Object.hasOwn(events[0], "query"), false);
  assert.equal(Object.hasOwn(events[0], "message"), false);
});

test("reuses one pool per runtime object", () => {
  const runtime = {};
  const first = createPostgresPool(FakePool, createOptions(runtime));
  const second = createPostgresPool(FakePool, {
    ...createOptions(runtime),
    env: { DATABASE_URL: "postgres://other:secret@db.example.net/other" }
  });
  assert.equal(first, second);
});

test("creates isolated pools for separate runtime objects", () => {
  const first = createPostgresPool(FakePool, createOptions({}));
  const second = createPostgresPool(FakePool, createOptions({}));
  assert.notEqual(first, second);
});

test("rejects a missing pool constructor", () => {
  assert.throws(() => createPostgresPool(null, createOptions({})), /postgres_pool_constructor_invalid/);
});

test("requires an idle-client error handler", () => {
  assert.throws(() => createPostgresPool(FakePool, {
    ...createOptions({}),
    onIdleError: null
  }), /postgres_idle_error_handler_required/);
});

test("does not cache a pool when constructor output is invalid", () => {
  class InvalidPool {}
  const runtime = {};
  assert.throws(() => createPostgresPool(InvalidPool, createOptions(runtime)), /postgres_pool_instance_invalid/);
  const valid = createPostgresPool(FakePool, createOptions(runtime));
  assert.ok(valid instanceof FakePool);
});

test("closes and clears the process pool", async () => {
  const runtime = {};
  const pool = createPostgresPool(FakePool, createOptions(runtime));
  assert.equal(await closePostgresPool(runtime), true);
  assert.equal(pool.endCount, 1);
  const next = createPostgresPool(FakePool, createOptions(runtime));
  assert.notEqual(next, pool);
});

test("does not clear the pool when shutdown fails", async () => {
  const runtime = {};
  const pool = createPostgresPool(FakePool, createOptions(runtime));
  pool.end = async () => { throw new Error("shutdown_failed"); };
  await assert.rejects(closePostgresPool(runtime), /shutdown_failed/);
  assert.equal(createPostgresPool(FakePool, createOptions(runtime)), pool);
});

test("returns false when no pool is registered", async () => {
  assert.equal(await closePostgresPool({}), false);
});

test("exposes safe pool pressure counters", () => {
  const stats = getPostgresPoolStats({
    totalCount: 4,
    idleCount: 2,
    waitingCount: 1
  });
  assert.deepEqual(stats, { totalCount: 4, idleCount: 2, waitingCount: 1 });
});

test("normalizes invalid pool counters to zero", () => {
  assert.deepEqual(getPostgresPoolStats({ totalCount: -1, idleCount: NaN, waitingCount: "4" }), {
    totalCount: 0,
    idleCount: 0,
    waitingCount: 0
  });
});
