import test from "node:test";
import assert from "node:assert/strict";
import {
  createCatalogImportQueueItem,
  fingerprintCatalogImport,
  transitionCatalogImportQueueItem
} from "./catalog-import-queue.mjs";

const draft = { source: { id: "src-1" }, products: [{ code: "SKU-1", nameFa: "نمونه" }] };
const manifest = { items: [] };
const item = () => createCatalogImportQueueItem(draft, manifest, {
  sourceRef: "https://example.com/source/1",
  actorId: "operator-1",
  id: "queue-1",
  now: "2027-01-01T10:00:00.000Z"
});

test("import fingerprint is deterministic across object key order", () => {
  assert.equal(fingerprintCatalogImport({ b: 2, a: 1 }, manifest), fingerprintCatalogImport({ a: 1, b: 2 }, manifest));
});

test("queue envelope records provenance and starts imported", () => {
  const created = item();
  assert.equal(created.state, "imported");
  assert.equal(created.revision, 1);
  assert.equal(created.sourceRef, "https://example.com/source/1");
  assert.match(created.fingerprint, /^[a-f0-9]{64}$/);
});

test("queue transitions require optimistic revision and actor", () => {
  const created = item();
  const next = transitionCatalogImportQueueItem(created, "needs_review", {
    expectedRevision: 1, actorId: "reviewer-1"
  });
  assert.equal(next.state, "needs_review");
  assert.equal(next.revision, 2);
  assert.throws(() => transitionCatalogImportQueueItem(created, "needs_review", {
    expectedRevision: 2, actorId: "reviewer-1"
  }), /revision_conflict/);
});

test("illegal state transitions are rejected", () => {
  assert.throws(() => transitionCatalogImportQueueItem(item(), "published", {
    expectedRevision: 1, actorId: "reviewer-1"
  }), /transition_invalid/);
});

test("publication requires clean audit and evidenced approvals for all stages", () => {
  let current = item();
  current = transitionCatalogImportQueueItem(current, "needs_review", { expectedRevision: 1, actorId: "r1" });
  current = transitionCatalogImportQueueItem(current, "verified", { expectedRevision: 2, actorId: "r1" });
  current = transitionCatalogImportQueueItem(current, "approved", { expectedRevision: 3, actorId: "r1" });
  const approvals = Object.fromEntries(["commercial", "inventory", "media_rights", "catalog"].map((stage) => [
    stage, { status: "approved", evidenceRef: "evidence:" + stage }
  ]));
  assert.throws(() => transitionCatalogImportQueueItem(current, "published", {
    expectedRevision: 4, actorId: "publisher", audit: { publishable: false }, approvals
  }), /audit_blocked/);
  assert.throws(() => transitionCatalogImportQueueItem(current, "published", {
    expectedRevision: 4, actorId: "publisher", audit: { publishable: true }, approvals: {}
  }), /approvals_incomplete/);
  const published = transitionCatalogImportQueueItem(current, "published", {
    expectedRevision: 4, actorId: "publisher", audit: { publishable: true }, approvals
  });
  assert.equal(published.state, "published");
  assert.equal(published.revision, 5);
});

test("queue creation rejects missing provenance and actor", () => {
  assert.throws(() => createCatalogImportQueueItem(draft, manifest, { actorId: "operator" }), /source_ref_required/);
  assert.throws(() => createCatalogImportQueueItem(draft, manifest, { sourceRef: "source" }), /actor_required/);
});
