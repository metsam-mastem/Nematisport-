import test from "node:test";
import assert from "node:assert/strict";
import { recordCatalogDecision, listCatalogDecisions } from "./catalog-decision-ledger.mjs";

test("PostgreSQL catalogue decisions use a transaction, advisory lock and audit insert", async () => {
  const calls = [];
  let released = false;
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("MAX(revision)")) return { rows: [{ revision: 3 }] };
      return { rows: [] };
    },
    release() { released = true; }
  };
  const pool = { async connect() { return client; } };
  const result = await recordCatalogDecision({
    candidateId: "source:tee-002", stage: "inventory", status: "approved",
    actorId: "admin-42", evidenceRef: "inventory-check-2027-01-01"
  }, { env: { NEMATISPORT_PERSISTENCE: "postgres", DATABASE_URL: "postgres://test" }, pool });

  assert.equal(result.revision, 4);
  assert.equal(result.status, "approved");
  assert.ok(calls.some((call) => call.sql === "BEGIN"));
  assert.ok(calls.some((call) => call.sql.includes("pg_advisory_xact_lock")));
  assert.ok(calls.some((call) => call.sql.includes("INSERT INTO catalog_decisions")));
  assert.ok(calls.some((call) => call.sql.includes("INSERT INTO audit_events")));
  assert.ok(calls.some((call) => call.sql === "COMMIT"));
  assert.equal(released, true);
});

test("PostgreSQL catalogue decision listing is parameterized", async () => {
  let observed;
  const pool = {
    async query(sql, values) {
      observed = { sql, values };
      return { rows: [{ candidateId: "source:tee-003", stage: "catalog", revision: 1 }] };
    }
  };
  const result = await listCatalogDecisions("source:tee-003", {
    env: { NEMATISPORT_PERSISTENCE: "postgres", DATABASE_URL: "postgres://test" }, pool
  });
  assert.equal(result.length, 1);
  assert.deepEqual(observed.values, ["source:tee-003"]);
  assert.match(observed.sql, /WHERE candidate_id=\$1/);
});
