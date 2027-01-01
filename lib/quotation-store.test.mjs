import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase, openLocalDatabase, saveOrderInquiry } from "./local-db.mjs";
import {
  findOrCreateExternalIdentity, bootstrapFirstAdmin, createIdentitySession, resolveIdentitySession
} from "./identity-store.mjs";
import { createCustomRole, setCustomRolePermissions, assignCustomRoleToUser } from "./custom-role-store.mjs";
import {
  createQuotationRevision, getQuotation, decideQuotation
} from "./quotation-store.mjs";

function withDb(run) {
  const dir = mkdtempSync(join(tmpdir(), "nemati-quotation-"));
  const filename = join(dir, "quotation.sqlite");
  try { return run(filename); }
  finally { closeLocalDatabase(filename); rmSync(dir, { recursive: true, force: true }); }
}
function createUser(filename, subject) {
  return findOrCreateExternalIdentity({
    issuer: "https://id.example.test", subject,
    email: subject + "@example.test", emailVerified: true
  }, filename).userId;
}
function sessionFor(filename, userId) {
  const token = createIdentitySession(userId, { filename });
  return resolveIdentitySession(token.token, { filename });
}
function fixture(filename) {
  const adminId = createUser(filename, "quotation-admin");
  bootstrapFirstAdmin({
    issuer: "https://id.example.test", subject: "quotation-admin",
    confirmation: "NEMATI_BOOTSTRAP_FIRST_ADMIN"
  }, { filename });
  const admin = sessionFor(filename, adminId);
  const managerId = createUser(filename, "quotation-manager");
  const role = createCustomRole({ actorSession: admin, name: "Quotation Manager", key: "quotation-manager" }, { filename });
  setCustomRolePermissions({
    actorSession: admin, roleId: role.id,
    permissions: ["inquiries:read:any", "inquiries:update:any"]
  }, { filename });
  assignCustomRoleToUser({ actorSession: admin, userId: managerId, roleId: role.id }, { filename });
  const manager = sessionFor(filename, managerId);
  const customerId = createUser(filename, "quotation-customer");
  const customer = sessionFor(filename, customerId);
  const otherCustomer = sessionFor(filename, createUser(filename, "quotation-other"));
  const inquiry = saveOrderInquiry({
    customer_name: "Demo Customer", phone: "+989120000000", email: "customer@example.test",
    inquiry_type: "wholesale", quantity: 100, details: "Sample wholesale sportswear order inquiry."
  }, filename, customerId);
  openLocalDatabase(filename).prepare("UPDATE order_inquiries SET status='in_review' WHERE id=?").run(inquiry.id);
  return { admin, manager, customer, otherCustomer, customerId, inquiry };
}
function quotationInput(f, overrides = {}) {
  return {
    actorSession: f.manager,
    inquiryId: f.inquiry.id,
    idempotencyKey: "quotation-revision-" + (overrides.quotationId ? "2" : "1"),
    currency: "IRR",
    issueDate: "2027-01-01",
    validUntil: "2027-01-15",
    paymentTerms: "50% deposit; balance before dispatch (DEMO)",
    deliveryTerms: "Delivery date subject to production confirmation (DEMO)",
    lines: [
      { description: "Custom sports shirt (DEMO)", quantity: 100, unit: "piece", unitPriceMinorUnits: 2500000, taxMinorUnits: 0 },
      { description: "Print setup (DEMO)", quantity: 1, unit: "job", unitPriceMinorUnits: 5000000, taxMinorUnits: 0 }
    ],
    discountMinorUnits: 5000000,
    shippingMinorUnits: 0,
    ...overrides
  };
}

test("prevents multiple active quotations for one inquiry", () => withDb((filename) => {
  const f = fixture(filename);
  createQuotationRevision(quotationInput(f), { filename });
  assert.throws(() => createQuotationRevision(quotationInput(f, {
    idempotencyKey: "quotation-revision-duplicate"
  }), { filename }), /active_quotation_exists/);
}));

test("rejects quotation issuance before inquiry review", () => withDb((filename) => {
  const f = fixture(filename);
  openLocalDatabase(filename).prepare("UPDATE order_inquiries SET status='pending' WHERE id=?").run(f.inquiry.id);
  assert.throws(() => createQuotationRevision(quotationInput(f), { filename }), /inquiry_not_ready_for_quotation/);
}));

test("creates an immutable issued quotation revision with integer totals and audit evidence", () => withDb((filename) => {
  const f = fixture(filename);
  const quotation = createQuotationRevision(quotationInput(f), { filename });
  assert.equal(quotation.status, "issued");
  assert.equal(openLocalDatabase(filename).prepare("SELECT status FROM order_inquiries WHERE id=?").get(f.inquiry.id).status, "quoted");
  assert.equal(quotation.latestRevisionNumber, 1);
  assert.equal(quotation.currentRevision.totalMinorUnits, 250000000);
  const replay = createQuotationRevision(quotationInput(f), { filename });
  assert.equal(replay.id, quotation.id);
  assert.equal(replay.reused, true);
  assert.equal(quotation.currentRevision.lines.length, 2);
  assert.equal(getQuotation({ actorSession: f.customer, quotationId: quotation.id }, { filename }).id, quotation.id);
  const event = openAudit(filename, quotation.id);
  assert.equal(event.event_type, "quotation.revision.issued");
}));

test("rejects invalid monetary arithmetic, invalid dates and empty lines", () => withDb((filename) => {
  const f = fixture(filename);
  assert.throws(() => createQuotationRevision(quotationInput(f, {
    discountMinorUnits: 999999999
  }), { filename }), /invalid_quotation_discount/);
  assert.throws(() => createQuotationRevision(quotationInput(f, {
    validUntil: "2026-12-31"
  }), { filename }), /invalid_quotation_validity/);
  assert.throws(() => createQuotationRevision(quotationInput(f, { lines: [] }), { filename }), /invalid_quotation_lines/);
  assert.throws(() => createQuotationRevision(quotationInput(f, {
    lines: [{ description: "Bad amount", quantity: 1, unit: "piece", unitPriceMinorUnits: 1.5, taxMinorUnits: 0 }]
  }), { filename }), /invalid_quotation_line_amount/);
}));

test("only the linked customer can accept a current, unexpired quotation revision", () => withDb((filename) => {
  const f = fixture(filename);
  const quotation = createQuotationRevision(quotationInput(f), { filename });
  assert.throws(() => decideQuotation({
    actorSession: f.otherCustomer, quotationId: quotation.id, decision: "accepted"
  }, { filename }), /forbidden/);
  assert.throws(() => decideQuotation({
    actorSession: f.manager, quotationId: quotation.id, decision: "accepted"
  }, { filename }), /forbidden/);
  const accepted = decideQuotation({
    actorSession: f.customer, quotationId: quotation.id, decision: "accepted"
  }, { filename, now: new Date("2027-01-05T00:00:00.000Z") });
  assert.equal(accepted.status, "accepted");
  assert.equal(accepted.currentRevision.status, "accepted");
  assert.equal(accepted.currentRevision.revisionNumber, 1);
  assert.equal(openLocalDatabase(filename).prepare("SELECT status FROM order_inquiries WHERE id=?").get(f.inquiry.id).status, "accepted");
}));

test("a revised quotation supersedes the old offer and rejects stale acceptance", () => withDb((filename) => {
  const f = fixture(filename);
  const first = createQuotationRevision(quotationInput(f), { filename });
  const second = createQuotationRevision(quotationInput(f, {
    quotationId: first.id,
    lines: [{ description: "Revised sports shirt (DEMO)", quantity: 100, unit: "piece", unitPriceMinorUnits: 2600000, taxMinorUnits: 0 }],
    discountMinorUnits: 0
  }), { filename });
  assert.equal(second.latestRevisionNumber, 2);
  assert.throws(() => decideQuotation({
    actorSession: f.customer, quotationId: first.id, revisionNumber: 1, decision: "accepted"
  }, { filename }), /stale_quotation_revision/);
  assert.equal(second.currentRevision.lines[0].unitPriceMinorUnits, 2600000);
}));

test("accepted quotations cannot be silently revised or accepted twice", () => withDb((filename) => {
  const f = fixture(filename);
  const quote = createQuotationRevision(quotationInput(f), { filename });
  decideQuotation({ actorSession: f.customer, quotationId: quote.id, decision: "accepted" }, {
    filename, now: new Date("2027-01-05T00:00:00.000Z")
  });
  assert.throws(() => createQuotationRevision(quotationInput(f, { quotationId: quote.id, idempotencyKey: "accepted-revision-02" }), { filename }), /accepted_quotation_immutable/);
  assert.throws(() => decideQuotation({
    actorSession: f.customer, quotationId: quote.id, decision: "rejected"
  }, { filename }), /quotation_already_decided/);
}));

test("marks an expired quotation as expired and blocks customer acceptance", () => withDb((filename) => {
  const f = fixture(filename);
  const quote = createQuotationRevision(quotationInput(f, { validUntil: "2027-01-02" }), { filename });
  assert.throws(() => decideQuotation({
    actorSession: f.customer, quotationId: quote.id, decision: "accepted"
  }, { filename, now: new Date("2027-01-03T00:00:00.000Z") }), /quotation_expired/);
  const updated = getQuotation({ actorSession: f.manager, quotationId: quote.id }, { filename });
  assert.equal(updated.status, "expired");
  assert.equal(updated.currentRevision.status, "expired");
  const renewed = createQuotationRevision(quotationInput(f, {
    quotationId: quote.id,
    idempotencyKey: "quotation-reissue-02",
    validUntil: "2027-01-20"
  }), { filename });
  assert.equal(renewed.latestRevisionNumber, 2);
  assert.equal(renewed.status, "issued");
  assert.equal(renewed.currentRevision.validUntil, "2027-01-20");
}));

function openAudit(filename, quotationId) {
  return openLocalDatabase(filename).prepare(
    "SELECT event_type FROM audit_events WHERE entity_type='quotation' AND entity_id=? ORDER BY created_at DESC LIMIT 1"
  ).get(quotationId);
}
