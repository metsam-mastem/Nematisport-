import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openLocalDatabase, closeLocalDatabase } from "./local-db.mjs";
import {
  findOrCreateExternalIdentity, bootstrapFirstAdmin, createIdentitySession, resolveIdentitySession
} from "./identity-store.mjs";
import {
  createCustomRole, setCustomRolePermissions, assignCustomRoleToUser
} from "./custom-role-store.mjs";
import {
  createFinanceAccount, createAccountingPeriod, createDraftJournal, getFinanceJournal
} from "./finance-journal-store.mjs";

function withDb(run) {
  const dir = mkdtempSync(join(tmpdir(), "nemati-finance-ledger-"));
  const filename = join(dir, "finance.sqlite");
  try { return run(filename); }
  finally { closeLocalDatabase(filename); rmSync(dir, { recursive: true, force: true }); }
}
function createUser(filename, subject) {
  return findOrCreateExternalIdentity({
    issuer: "https://id.example.test", subject,
    email: subject + "@example.test", emailVerified: true
  }, filename).userId;
}
function financeActor(filename, subject = "finance-operator") {
  const adminId = createUser(filename, "finance-admin");
  bootstrapFirstAdmin({
    issuer: "https://id.example.test", subject: "finance-admin",
    confirmation: "NEMATI_BOOTSTRAP_FIRST_ADMIN"
  }, { filename });
  const adminToken = createIdentitySession(adminId, { filename });
  const admin = resolveIdentitySession(adminToken.token, { filename });
  const userId = createUser(filename, subject);
  const role = createCustomRole({
    actorSession: admin, name: "Finance Operator", key: "finance-operator"
  }, { filename });
  setCustomRolePermissions({
    actorSession: admin, roleId: role.id,
    permissions: [
      "finance:accounts:manage", "finance:period:manage",
      "finance:journal:create", "finance:journal:read"
    ]
  }, { filename });
  assignCustomRoleToUser({
    actorSession: admin, userId, roleId: role.id
  }, { filename });
  const token = createIdentitySession(userId, { filename });
  return resolveIdentitySession(token.token, { filename });
}
function fixture(filename) {
  const actor = financeActor(filename);
  const cash = createFinanceAccount({
    actorSession: actor, code: "1000", name: "Cash", accountType: "asset"
  }, { filename });
  const sales = createFinanceAccount({
    actorSession: actor, code: "4000", name: "Sales Revenue", accountType: "revenue"
  }, { filename });
  const period = createAccountingPeriod({
    actorSession: actor, code: "FY2027", startsOn: "2027-01-01", endsOn: "2027-12-31"
  }, { filename });
  return { actor, cash, sales, period };
}
function journalInput(f) {
  return {
    actorSession: f.actor, periodId: f.period.id, journalDate: "2027-01-01",
    currency: "IRR", description: "Opening sales receipt", idempotencyKey: "sale-2027-0001",
    lines: [
      { accountId: f.cash.id, direction: "debit", amountMinorUnits: 125000 },
      { accountId: f.sales.id, direction: "credit", amountMinorUnits: 125000 }
    ]
  };
}

test("creates finance accounts, non-overlapping periods and balanced draft journals", () => withDb((filename) => {
  const f = fixture(filename);
  assert.equal(f.cash.normalBalance, "debit");
  assert.equal(f.sales.normalBalance, "credit");
  const journal = createDraftJournal(journalInput(f), { filename });
  assert.equal(journal.status, "draft");
  assert.equal(journal.currency, "IRR");
  assert.equal(journal.totalMinorUnits, 125000);
  assert.equal(journal.lines.length, 2);
  assert.equal(journal.lines[0].accountCode, "1000");
  assert.equal(getFinanceJournal({ actorSession: f.actor, journalId: journal.id }, { filename }).id, journal.id);
  const audit = openLocalDatabase(filename).prepare(
    "SELECT event_type FROM audit_events WHERE entity_type='finance_journal' AND entity_id=?"
  ).get(journal.id);
  assert.equal(audit.event_type, "finance.journal.draft_created");
}));

test("rejects unbalanced, one-sided, zero, negative, fractional and unsafe amounts", () => withDb((filename) => {
  const f = fixture(filename), input = journalInput(f);
  assert.throws(() => createDraftJournal({ ...input, idempotencyKey: "bad-balance-01",
    lines: [{ ...input.lines[0], amountMinorUnits: 100 }, { ...input.lines[1], amountMinorUnits: 99 }]
  }, { filename }), /unbalanced_journal/);
  assert.throws(() => createDraftJournal({ ...input, idempotencyKey: "one-sided-001",
    lines: [input.lines[0], { ...input.lines[1], direction: "debit" }]
  }, { filename }), /unbalanced_journal/);
  for (const amountMinorUnits of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => createDraftJournal({ ...input, idempotencyKey: "invalid-amount-" + String(amountMinorUnits),
      lines: [{ ...input.lines[0], amountMinorUnits }, { ...input.lines[1], amountMinorUnits }]
    }, { filename }), /invalid_journal_amount/);
  }
  assert.throws(() => createDraftJournal({ ...input, idempotencyKey: "few-lines-0001", lines: [input.lines[0]] }, { filename }), /invalid_journal_lines/);
}));

test("enforces open accounting period and journal date boundaries", () => withDb((filename) => {
  const f = fixture(filename), input = journalInput(f);
  assert.throws(() => createDraftJournal({ ...input, journalDate: "2026-12-31", idempotencyKey: "outside-0001" }, { filename }), /journal_date_outside_period/);
  openLocalDatabase(filename).prepare("UPDATE accounting_periods SET status='closed' WHERE id=?").run(f.period.id);
  assert.throws(() => createDraftJournal({ ...input, idempotencyKey: "closed-period-01" }, { filename }), /accounting_period_closed/);
}));

test("rejects overlapping periods and invalid calendar dates", () => withDb((filename) => {
  const f = fixture(filename);
  assert.throws(() => createAccountingPeriod({
    actorSession: f.actor, code: "FY2027-H2", startsOn: "2027-07-01", endsOn: "2028-06-30"
  }, { filename }), /accounting_period_overlap/);
  assert.throws(() => createAccountingPeriod({
    actorSession: f.actor, code: "BAD-DATE", startsOn: "2027-02-29", endsOn: "2027-12-31"
  }, { filename }), /invalid_period_start/);
}));

test("makes journal idempotency replay-safe and rejects key reuse with changed payload", () => withDb((filename) => {
  const f = fixture(filename), input = journalInput(f);
  const first = createDraftJournal(input, { filename });
  const replay = createDraftJournal(input, { filename });
  assert.equal(replay.id, first.id);
  assert.equal(replay.reused, true);
  assert.throws(() => createDraftJournal({
    ...input, description: "Changed after original request"
  }, { filename }), /idempotency_key_conflict/);
  assert.equal(openLocalDatabase(filename).prepare("SELECT COUNT(*) AS count FROM finance_journals").get().count, 1);
}));

test("rejects unknown and frozen accounts and denies actors without finance permissions", () => withDb((filename) => {
  const f = fixture(filename), input = journalInput(f);
  assert.throws(() => createDraftJournal({
    ...input, idempotencyKey: "unknown-account-01",
    lines: [{ ...input.lines[0], accountId: "missing-account" }, input.lines[1]]
  }, { filename }), /finance_account_not_found/);
  openLocalDatabase(filename).prepare("UPDATE finance_accounts SET status='frozen' WHERE id=?").run(f.cash.id);
  assert.throws(() => createDraftJournal({ ...input, idempotencyKey: "frozen-account-01" }, { filename }), /finance_account_inactive/);
  const customerId = createUser(filename, "finance-no-access");
  const token = createIdentitySession(customerId, { filename });
  const customer = resolveIdentitySession(token.token, { filename });
  assert.throws(() => createDraftJournal({ ...input, actorSession: customer, idempotencyKey: "no-access-0001" }, { filename }), /forbidden/);
}));

test("requires explicit ISO currency and safe period and journal identifiers", () => withDb((filename) => {
  const f = fixture(filename), input = journalInput(f);
  assert.throws(() => createDraftJournal({ ...input, currency: "toman", idempotencyKey: "bad-currency-001" }, { filename }), /invalid_currency/);
  assert.throws(() => createDraftJournal({ ...input, journalDate: "2027-02-30", idempotencyKey: "bad-date-00001" }, { filename }), /invalid_journal_date/);
}));
