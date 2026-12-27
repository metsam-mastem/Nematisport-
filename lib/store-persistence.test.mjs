import test from "node:test";
import assert from "node:assert/strict";
import { readStoreProducts } from "./store-persistence.mjs";

test("defaults to SQLite without opening PostgreSQL", async () => {
  let sqliteCalls = 0, postgresCalls = 0;
  const rows = [{ id: "local" }];
  const result = await readStoreProducts({
    env: {},
    sqliteReader: () => { sqliteCalls += 1; return rows; },
    postgresReader: async () => { postgresCalls += 1; return []; }
  });
  assert.equal(result, rows);
  assert.equal(sqliteCalls, 1);
  assert.equal(postgresCalls, 0);
});

test("explicit PostgreSQL mode reads only PostgreSQL", async () => {
  let sqliteCalls = 0, postgresCalls = 0;
  const rows = [{ id: "postgres" }];
  const result = await readStoreProducts({
    env: { NEMATISPORT_PERSISTENCE: "postgres", DATABASE_URL: "postgresql://user:pass@db.example.test/store" },
    sqliteReader: () => { sqliteCalls += 1; return []; },
    postgresReader: async () => { postgresCalls += 1; return rows; }
  });
  assert.equal(result, rows);
  assert.equal(sqliteCalls, 0);
  assert.equal(postgresCalls, 1);
});

test("PostgreSQL mode fails closed when DATABASE_URL is missing", async () => {
  let sqliteCalls = 0;
  await assert.rejects(() => readStoreProducts({
    env: { NEMATISPORT_PERSISTENCE: "postgres" },
    sqliteReader: () => { sqliteCalls += 1; return []; },
    postgresReader: async () => []
  }), /postgres_persistence_requires_database_url/);
  assert.equal(sqliteCalls, 0);
});

test("unknown persistence modes are rejected", async () => {
  let sqliteCalls = 0;
  await assert.rejects(() => readStoreProducts({
    env: { NEMATISPORT_PERSISTENCE: "hybrid" },
    sqliteReader: () => { sqliteCalls += 1; return []; },
    postgresReader: async () => []
  }), /persistence_mode_invalid/);
  assert.equal(sqliteCalls, 0);
});

test("PostgreSQL connection errors never trigger SQLite fallback", async () => {
  let sqliteCalls = 0;
  await assert.rejects(() => readStoreProducts({
    env: { NEMATISPORT_PERSISTENCE: "postgres", DATABASE_URL: "postgresql://user:pass@db.example.test/store" },
    sqliteReader: () => { sqliteCalls += 1; return []; },
    postgresReader: async () => { throw new Error("postgres_connection_failed"); }
  }), /postgres_connection_failed/);
  assert.equal(sqliteCalls, 0);
});
