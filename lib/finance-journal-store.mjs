import { createHash, randomUUID } from "node:crypto";
import { openLocalDatabase } from "./local-db.mjs";
import { readCustomRoleGrants } from "./custom-role-store.mjs";
import { authorizeAccess } from "./identity-access.mjs";

const ACCOUNT_TYPES = new Set(["asset", "liability", "equity", "revenue", "expense"]);
const ACCOUNT_CODE = /^[A-Z0-9][A-Z0-9._-]{1,31}$/;
const PERIOD_CODE = /^[A-Z0-9][A-Z0-9._-]{1,31}$/;
const CURRENCY = /^[A-Z]{3}$/;
const MAX_LINES = 200;

function ensureSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_accounts (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      account_type TEXT NOT NULL CHECK(account_type IN ('asset','liability','equity','revenue','expense')),
      normal_balance TEXT NOT NULL CHECK(normal_balance IN ('debit','credit')),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','frozen')),
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS accounting_periods (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      starts_on TEXT NOT NULL,
      ends_on TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      CHECK(ends_on >= starts_on)
    );
    CREATE TABLE IF NOT EXISTS finance_journals (
      id TEXT PRIMARY KEY,
      idempotency_key TEXT NOT NULL UNIQUE,
      request_fingerprint TEXT NOT NULL,
      period_id TEXT NOT NULL REFERENCES accounting_periods(id) ON DELETE RESTRICT,
      journal_date TEXT NOT NULL,
      currency TEXT NOT NULL CHECK(length(currency)=3),
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted','approved','posted','reversed')),
      total_minor_units INTEGER NOT NULL CHECK(total_minor_units > 0),
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS finance_journals_period_date_idx
      ON finance_journals(period_id,journal_date,status);
    CREATE TABLE IF NOT EXISTS finance_journal_lines (
      id TEXT PRIMARY KEY,
      journal_id TEXT NOT NULL REFERENCES finance_journals(id) ON DELETE RESTRICT,
      line_number INTEGER NOT NULL CHECK(line_number > 0),
      account_id TEXT NOT NULL REFERENCES finance_accounts(id) ON DELETE RESTRICT,
      direction TEXT NOT NULL CHECK(direction IN ('debit','credit')),
      amount_minor_units INTEGER NOT NULL CHECK(amount_minor_units > 0),
      description TEXT,
      UNIQUE(journal_id,line_number)
    );
    CREATE INDEX IF NOT EXISTS finance_journal_lines_account_idx
      ON finance_journal_lines(account_id,journal_id);
  `);
}

function audit(db, actorId, eventType, entityType, entityId, details = {}) {
  db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)")
    .run(randomUUID(), eventType, entityType, entityId,
      JSON.stringify({ actor_id: actorId, ...details }), new Date().toISOString());
}

function currentActor(db, candidate, permission) {
  if (!candidate || typeof candidate.sub !== "string" || typeof candidate.sid !== "string") {
    throw new Error("forbidden");
  }
  const row = db.prepare(`
    SELECT s.id AS sid,s.user_id AS sub,s.expires_at AS expiresAt,u.status
    FROM identity_sessions s
    JOIN identity_users u ON u.id=s.user_id
    WHERE s.id=? AND s.user_id=? AND s.revoked_at IS NULL
  `).get(candidate.sid, candidate.sub);
  if (!row || row.status !== "active" || Date.parse(row.expiresAt) <= Date.now()) {
    throw new Error("forbidden");
  }
  const session = {
    sub: row.sub,
    sid: row.sid,
    roleBindings: db.prepare(`
      SELECT role,scope_id AS scopeId FROM identity_role_bindings
      WHERE user_id=? AND revoked_at IS NULL ORDER BY granted_at
    `).all(row.sub),
    permissionGrants: readCustomRoleGrants(db, row.sub)
  };
  if (!authorizeAccess(session, permission)) throw new Error("forbidden");
  return session;
}

function validateDate(value, field) {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) {
    throw new Error(`invalid_${field}`);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new Error(`invalid_${field}`);
  }
  return value;
}

function readJournal(db, id) {
  const journal = db.prepare(`
    SELECT id,period_id AS periodId,journal_date AS journalDate,currency,description,status,
      total_minor_units AS totalMinorUnits,created_by AS createdBy,created_at AS createdAt
    FROM finance_journals WHERE id=?
  `).get(id);
  if (!journal) return null;
  const lines = db.prepare(`
    SELECT l.id,l.line_number AS lineNumber,l.account_id AS accountId,a.code AS accountCode,
      a.name AS accountName,l.direction,l.amount_minor_units AS amountMinorUnits,l.description
    FROM finance_journal_lines l JOIN finance_accounts a ON a.id=l.account_id
    WHERE l.journal_id=? ORDER BY l.line_number
  `).all(id);
  return { ...journal, lines };
}

export function createFinanceAccount(input, options = {}) {
  const { actorSession, code, name, accountType } = input ?? {};
  if (typeof code !== "string" || !ACCOUNT_CODE.test(code)) throw new Error("invalid_finance_account_code");
  if (typeof name !== "string" || !name.trim() || name.trim().length > 120) throw new Error("invalid_finance_account_name");
  if (!ACCOUNT_TYPES.has(accountType)) throw new Error("invalid_finance_account_type");
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const actor = currentActor(db, actorSession, "finance:accounts:manage");
    const normalBalance = accountType === "asset" || accountType === "expense" ? "debit" : "credit";
    const id = randomUUID(), createdAt = new Date().toISOString();
    db.prepare(`INSERT INTO finance_accounts(id,code,name,account_type,normal_balance,created_by,created_at)
      VALUES(?,?,?,?,?,?,?)`).run(id, code, name.trim(), accountType, normalBalance, actor.sub, createdAt);
    audit(db, actor.sub, "finance.account.created", "finance_account", id, { code, account_type: accountType });
    db.exec("COMMIT");
    return { id, code, name: name.trim(), accountType, normalBalance, status: "active" };
  } catch (error) {
    db.exec("ROLLBACK");
    if (String(error?.message ?? "").includes("UNIQUE constraint failed: finance_accounts.code")) {
      throw new Error("finance_account_code_exists");
    }
    throw error;
  }
}

export function createAccountingPeriod(input, options = {}) {
  const { actorSession, code, startsOn, endsOn } = input ?? {};
  if (typeof code !== "string" || !PERIOD_CODE.test(code)) throw new Error("invalid_accounting_period_code");
  validateDate(startsOn, "period_start");
  validateDate(endsOn, "period_end");
  if (endsOn < startsOn) throw new Error("invalid_accounting_period_range");
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const actor = currentActor(db, actorSession, "finance:period:manage");
    const overlap = db.prepare(`
      SELECT id FROM accounting_periods
      WHERE NOT (ends_on < ? OR starts_on > ?) LIMIT 1
    `).get(startsOn, endsOn);
    if (overlap) throw new Error("accounting_period_overlap");
    const id = randomUUID(), createdAt = new Date().toISOString();
    db.prepare(`INSERT INTO accounting_periods(id,code,starts_on,ends_on,created_by,created_at)
      VALUES(?,?,?,?,?,?)`).run(id, code, startsOn, endsOn, actor.sub, createdAt);
    audit(db, actor.sub, "finance.period.created", "accounting_period", id, { code, starts_on: startsOn, ends_on: endsOn });
    db.exec("COMMIT");
    return { id, code, startsOn, endsOn, status: "open" };
  } catch (error) {
    db.exec("ROLLBACK");
    if (String(error?.message ?? "").includes("UNIQUE constraint failed: accounting_periods.code")) {
      throw new Error("accounting_period_code_exists");
    }
    throw error;
  }
}

export function createDraftJournal(input, options = {}) {
  const { actorSession, periodId, journalDate, currency, description, idempotencyKey, lines } = input ?? {};
  validateDate(journalDate, "journal_date");
  if (typeof periodId !== "string" || !periodId) throw new Error("invalid_accounting_period_id");
  if (typeof currency !== "string" || !CURRENCY.test(currency)) throw new Error("invalid_currency");
  if (typeof description !== "string" || !description.trim() || description.trim().length > 500) throw new Error("invalid_journal_description");
  if (typeof idempotencyKey !== "string" || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
    throw new Error("invalid_idempotency_key");
  }
  if (!Array.isArray(lines) || lines.length < 2 || lines.length > MAX_LINES) throw new Error("invalid_journal_lines");
  let debit = 0, credit = 0;
  const normalizedLines = lines.map((line, index) => {
    if (!line || typeof line.accountId !== "string" || !line.accountId) throw new Error("invalid_journal_account");
    if (line.direction !== "debit" && line.direction !== "credit") throw new Error("invalid_journal_direction");
    if (!Number.isSafeInteger(line.amountMinorUnits) || line.amountMinorUnits <= 0) throw new Error("invalid_journal_amount");
    if (line.description !== undefined && line.description !== null &&
        (typeof line.description !== "string" || line.description.length > 240)) throw new Error("invalid_journal_line_description");
    if (line.direction === "debit") debit += line.amountMinorUnits;
    else credit += line.amountMinorUnits;
    if (!Number.isSafeInteger(debit) || !Number.isSafeInteger(credit)) throw new Error("journal_total_overflow");
    return {
      lineNumber: index + 1,
      accountId: line.accountId,
      direction: line.direction,
      amountMinorUnits: line.amountMinorUnits,
      description: line.description?.trim() || null
    };
  });
  if (debit <= 0 || credit <= 0 || debit !== credit) throw new Error("unbalanced_journal");
  const fingerprint = createHash("sha256").update(JSON.stringify({
    periodId, journalDate, currency, description: description.trim(), lines: normalizedLines
  })).digest("hex");
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const actor = currentActor(db, actorSession, "finance:journal:create");
    const existing = db.prepare("SELECT id,request_fingerprint AS fingerprint FROM finance_journals WHERE idempotency_key=?")
      .get(idempotencyKey);
    if (existing) {
      if (existing.fingerprint !== fingerprint) throw new Error("idempotency_key_conflict");
      db.exec("COMMIT");
      return { ...readJournal(db, existing.id), reused: true };
    }
    const period = db.prepare("SELECT id,starts_on AS startsOn,ends_on AS endsOn,status FROM accounting_periods WHERE id=?")
      .get(periodId);
    if (!period) throw new Error("accounting_period_not_found");
    if (period.status !== "open") throw new Error("accounting_period_closed");
    if (journalDate < period.startsOn || journalDate > period.endsOn) throw new Error("journal_date_outside_period");
    const accountIds = [...new Set(normalizedLines.map((line) => line.accountId))];
    const placeholders = accountIds.map(() => "?").join(",");
    const accounts = db.prepare(`SELECT id,status FROM finance_accounts WHERE id IN (${placeholders})`).all(...accountIds);
    if (accounts.length !== accountIds.length) throw new Error("finance_account_not_found");
    if (accounts.some((account) => account.status !== "active")) throw new Error("finance_account_inactive");
    const id = randomUUID(), createdAt = new Date().toISOString();
    db.prepare(`INSERT INTO finance_journals(id,idempotency_key,request_fingerprint,period_id,journal_date,currency,description,total_minor_units,created_by,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).run(id, idempotencyKey, fingerprint, periodId, journalDate, currency, description.trim(), debit, actor.sub, createdAt);
    const insertLine = db.prepare(`INSERT INTO finance_journal_lines(id,journal_id,line_number,account_id,direction,amount_minor_units,description)
      VALUES(?,?,?,?,?,?,?)`);
    for (const line of normalizedLines) {
      insertLine.run(randomUUID(), id, line.lineNumber, line.accountId, line.direction, line.amountMinorUnits, line.description);
    }
    audit(db, actor.sub, "finance.journal.draft_created", "finance_journal", id, {
      currency, total_minor_units: debit, line_count: normalizedLines.length, period_id: periodId
    });
    db.exec("COMMIT");
    return { ...readJournal(db, id), reused: false };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function getFinanceJournal(input, options = {}) {
  const { actorSession, journalId } = input ?? {};
  if (typeof journalId !== "string" || !journalId) throw new Error("invalid_finance_journal_id");
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  currentActor(db, actorSession, "finance:journal:read");
  return readJournal(db, journalId);
}
