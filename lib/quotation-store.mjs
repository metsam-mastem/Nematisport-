import { createHash, randomUUID } from "node:crypto";
import { openLocalDatabase } from "./local-db.mjs";
import { readCustomRoleGrants } from "./custom-role-store.mjs";
import { authorizeAccess } from "./identity-access.mjs";

const CURRENCY = /^[A-Z]{3}$/;
const MAX_LINES = 100;
const MAX_MINOR_UNITS = Number.MAX_SAFE_INTEGER;

function ensureSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS quotations (
      id TEXT PRIMARY KEY,
      inquiry_id TEXT NOT NULL REFERENCES order_inquiries(id) ON DELETE RESTRICT,
      customer_user_id TEXT,
      latest_revision_number INTEGER NOT NULL DEFAULT 0 CHECK(latest_revision_number >= 0),
      status TEXT NOT NULL CHECK(status IN ('issued','accepted','rejected','expired')),
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS quotations_inquiry_idx ON quotations(inquiry_id,created_at);
    CREATE INDEX IF NOT EXISTS quotations_customer_idx ON quotations(customer_user_id,created_at);
    CREATE TABLE IF NOT EXISTS quotation_revisions (
      id TEXT PRIMARY KEY,
      quotation_id TEXT NOT NULL REFERENCES quotations(id) ON DELETE RESTRICT,
      revision_number INTEGER NOT NULL CHECK(revision_number > 0),
      idempotency_key TEXT NOT NULL UNIQUE,
      request_fingerprint TEXT NOT NULL,
      currency TEXT NOT NULL CHECK(length(currency)=3),
      issue_date TEXT NOT NULL,
      valid_until TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('issued','accepted','rejected','superseded','expired')),
      subtotal_minor_units INTEGER NOT NULL CHECK(subtotal_minor_units >= 0),
      discount_minor_units INTEGER NOT NULL CHECK(discount_minor_units >= 0),
      tax_minor_units INTEGER NOT NULL CHECK(tax_minor_units >= 0),
      shipping_minor_units INTEGER NOT NULL CHECK(shipping_minor_units >= 0),
      total_minor_units INTEGER NOT NULL CHECK(total_minor_units >= 0),
      payment_terms TEXT NOT NULL,
      delivery_terms TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(quotation_id,revision_number)
    );
    CREATE TABLE IF NOT EXISTS quotation_lines (
      id TEXT PRIMARY KEY,
      revision_id TEXT NOT NULL REFERENCES quotation_revisions(id) ON DELETE RESTRICT,
      line_number INTEGER NOT NULL CHECK(line_number > 0),
      description TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      unit TEXT NOT NULL,
      unit_price_minor_units INTEGER NOT NULL CHECK(unit_price_minor_units >= 0),
      tax_minor_units INTEGER NOT NULL CHECK(tax_minor_units >= 0),
      line_total_minor_units INTEGER NOT NULL CHECK(line_total_minor_units >= 0),
      UNIQUE(revision_id,line_number)
    );
    CREATE TABLE IF NOT EXISTS quotation_decisions (
      id TEXT PRIMARY KEY,
      quotation_id TEXT NOT NULL REFERENCES quotations(id) ON DELETE RESTRICT,
      revision_id TEXT NOT NULL REFERENCES quotation_revisions(id) ON DELETE RESTRICT,
      decision TEXT NOT NULL CHECK(decision IN ('accepted','rejected')),
      actor_id TEXT NOT NULL,
      channel TEXT NOT NULL,
      decided_at TEXT NOT NULL,
      UNIQUE(quotation_id,revision_id)
    );
    CREATE INDEX IF NOT EXISTS quotation_decisions_actor_idx ON quotation_decisions(actor_id,decided_at);
  `);
}

function currentActor(db, candidate) {
  if (!candidate || typeof candidate.sub !== "string" || typeof candidate.sid !== "string") {
    throw new Error("forbidden");
  }
  const row = db.prepare(`
    SELECT s.id AS sid,s.user_id AS sub,s.expires_at AS expiresAt,u.status
    FROM identity_sessions s JOIN identity_users u ON u.id=s.user_id
    WHERE s.id=? AND s.user_id=? AND s.revoked_at IS NULL
  `).get(candidate.sid,candidate.sub);
  if (!row || row.status !== "active" || Date.parse(row.expiresAt) <= Date.now()) throw new Error("forbidden");
  const session = {
    sub: row.sub, sid: row.sid,
    roleBindings: db.prepare(`
      SELECT role,scope_id AS scopeId FROM identity_role_bindings
      WHERE user_id=? AND revoked_at IS NULL ORDER BY granted_at
    `).all(row.sub),
    permissionGrants: readCustomRoleGrants(db,row.sub)
  };
  return session;
}

function validDate(value, code) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(code);
  const date = new Date(value + "T00:00:00.000Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== value) throw new Error(code);
  return value;
}
function safeMinor(value, code) {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_MINOR_UNITS) throw new Error(code);
  return value;
}
function cleanText(value, code, max = 500) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new Error(code);
  return value.trim();
}
function fingerprint(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
function readRevision(db, revisionId) {
  const revision = db.prepare(`
    SELECT id,quotation_id AS quotationId,revision_number AS revisionNumber,currency,
      issue_date AS issueDate,valid_until AS validUntil,status,
      subtotal_minor_units AS subtotalMinorUnits,discount_minor_units AS discountMinorUnits,
      tax_minor_units AS taxMinorUnits,shipping_minor_units AS shippingMinorUnits,
      total_minor_units AS totalMinorUnits,payment_terms AS paymentTerms,
      delivery_terms AS deliveryTerms,created_by AS createdBy,created_at AS createdAt
    FROM quotation_revisions WHERE id=?
  `).get(revisionId);
  if (!revision) return null;
  revision.lines = db.prepare(`
    SELECT id,line_number AS lineNumber,description,quantity,unit,
      unit_price_minor_units AS unitPriceMinorUnits,tax_minor_units AS taxMinorUnits,
      line_total_minor_units AS lineTotalMinorUnits
    FROM quotation_lines WHERE revision_id=? ORDER BY line_number
  `).all(revisionId);
  return revision;
}
function readQuotation(db, quotationId) {
  const quotation = db.prepare(`
    SELECT id,inquiry_id AS inquiryId,customer_user_id AS customerUserId,
      latest_revision_number AS latestRevisionNumber,status,
      created_by AS createdBy,created_at AS createdAt,updated_at AS updatedAt
    FROM quotations WHERE id=?
  `).get(quotationId);
  if (!quotation) return null;
  const current = db.prepare(`
    SELECT id FROM quotation_revisions WHERE quotation_id=? AND revision_number=?
  `).get(quotationId,quotation.latestRevisionNumber);
  quotation.currentRevision = current ? readRevision(db,current.id) : null;
  return quotation;
}
function hasInquiryPermission(session, action, scopeId) {
  return authorizeAccess(session,`inquiries:${action}:any`) ||
    authorizeAccess(session,`inquiries:${action}:scope`,{scopeId});
}
function assertInquiryManagerAccess(session, inquiry) {
  if (!hasInquiryPermission(session,"update",inquiry.scope_id)) throw new Error("forbidden");
}
function assertQuotationReadAccess(session, quotation, inquiry) {
  if (quotation.customerUserId && quotation.customerUserId === session.sub) return;
  if (hasInquiryPermission(session,"read",inquiry.scope_id)) return;
  throw new Error("forbidden");
}

export function createQuotationRevision(input, options = {}) {
  const {
    actorSession,inquiryId,quotationId=null,idempotencyKey,currency,issueDate,validUntil,
    paymentTerms,deliveryTerms,lines,discountMinorUnits=0,taxMinorUnits=0,shippingMinorUnits=0
  } = input ?? {};
  if (typeof idempotencyKey !== "string" || !/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) throw new Error("invalid_quotation_idempotency_key");
  if (typeof currency !== "string" || !CURRENCY.test(currency)) throw new Error("invalid_quotation_currency");
  validDate(issueDate,"invalid_quotation_issue_date");
  validDate(validUntil,"invalid_quotation_validity");
  if (validUntil < issueDate) throw new Error("invalid_quotation_validity");
  const payment = cleanText(paymentTerms,"invalid_quotation_payment_terms");
  const delivery = cleanText(deliveryTerms,"invalid_quotation_delivery_terms");
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > MAX_LINES) throw new Error("invalid_quotation_lines");
  const normalizedLines = lines.map((line) => {
    const description = cleanText(line?.description,"invalid_quotation_line_description",300);
    const unit = cleanText(line?.unit,"invalid_quotation_line_unit",32);
    if (!Number.isSafeInteger(line?.quantity) || line.quantity < 1 || line.quantity > 100000) throw new Error("invalid_quotation_line_quantity");
    const unitPrice = safeMinor(line?.unitPriceMinorUnits,"invalid_quotation_line_amount");
    const tax = safeMinor(line?.taxMinorUnits ?? 0,"invalid_quotation_line_amount");
    const base = line.quantity * unitPrice;
    const total = base + tax;
    if (!Number.isSafeInteger(base) || !Number.isSafeInteger(total)) throw new Error("invalid_quotation_line_amount");
    return { description,unit,quantity:line.quantity,unitPriceMinorUnits:unitPrice,taxMinorUnits:tax,lineTotalMinorUnits:total };
  });
  const subtotal = normalizedLines.reduce((sum,line) => sum + line.quantity * line.unitPriceMinorUnits,0);
  const lineTax = normalizedLines.reduce((sum,line) => sum + line.taxMinorUnits,0);
  const headerTax = safeMinor(taxMinorUnits,"invalid_quotation_tax");
  if (!Number.isSafeInteger(subtotal) || !Number.isSafeInteger(lineTax + headerTax)) throw new Error("invalid_quotation_total");
  const discount = safeMinor(discountMinorUnits,"invalid_quotation_discount");
  const shipping = safeMinor(shippingMinorUnits,"invalid_quotation_shipping");
  const tax = lineTax + headerTax;
  if (discount > subtotal) throw new Error("invalid_quotation_discount");
  const total = subtotal - discount + tax + shipping;
  if (!Number.isSafeInteger(total)) throw new Error("invalid_quotation_total");
  const normalized = { inquiryId,quotationId,currency,issueDate,validUntil,paymentTerms:payment,deliveryTerms:delivery,
    lines:normalizedLines,discountMinorUnits:discount,taxMinorUnits:headerTax,shippingMinorUnits:shipping };
  const requestFingerprint = fingerprint(normalized);
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const actor = currentActor(db,actorSession);
    const inquiry = db.prepare("SELECT id,customer_user_id,scope_id,status FROM order_inquiries WHERE id=?").get(inquiryId);
    if (!inquiry) throw new Error("inquiry_not_found");
    assertInquiryManagerAccess(actor,inquiry);
    const prior = db.prepare("SELECT id,request_fingerprint FROM quotation_revisions WHERE idempotency_key=?").get(idempotencyKey);
    if (prior) {
      if (prior.request_fingerprint !== requestFingerprint) throw new Error("quotation_idempotency_conflict");
      const replay = readQuotation(db,readRevision(db,prior.id).quotationId);
      db.exec("COMMIT");
      return { ...replay,reused:true };
    }
    let quote = quotationId ? db.prepare("SELECT * FROM quotations WHERE id=?").get(quotationId) : null;
    if (quotationId && !quote) throw new Error("quotation_not_found");
    if (quote && quote.inquiry_id !== inquiryId) throw new Error("quotation_inquiry_mismatch");
    if (quote && quote.status === "accepted") throw new Error("accepted_quotation_immutable");
    if (quote && !["issued","expired"].includes(quote.status)) throw new Error("quotation_not_revisable");
    if (quote && quote.customer_user_id !== inquiry.customer_user_id) throw new Error("quotation_customer_mismatch");
    if (!quotationId) {
      const active = db.prepare("SELECT id FROM quotations WHERE inquiry_id=? AND status IN ('issued','accepted') LIMIT 1").get(inquiryId);
      if (active) throw new Error("active_quotation_exists");
    }
    if (!["in_review","quoted"].includes(inquiry.status)) throw new Error("inquiry_not_ready_for_quotation");
    const now = new Date().toISOString();
    let id = quotationId;
    if (!quote) {
      id = randomUUID();
      db.prepare(`INSERT INTO quotations(id,inquiry_id,customer_user_id,latest_revision_number,status,created_by,created_at,updated_at)
        VALUES(?,?,?,0,'issued',?,?,?)`).run(id,inquiryId,inquiry.customer_user_id,actor.sub,now,now);
    } else {
      db.prepare(`UPDATE quotation_revisions SET status='superseded'
        WHERE quotation_id=? AND revision_number=? AND status='issued'`).run(id,quote.latest_revision_number);
    }
    const revisionNumber = quote ? quote.latest_revision_number + 1 : 1;
    const revisionId = randomUUID();
    db.prepare(`INSERT INTO quotation_revisions(id,quotation_id,revision_number,idempotency_key,request_fingerprint,
      currency,issue_date,valid_until,status,subtotal_minor_units,discount_minor_units,tax_minor_units,
      shipping_minor_units,total_minor_units,payment_terms,delivery_terms,created_by,created_at)
      VALUES(?,?,?,?,?,?,?,?,'issued',?,?,?,?,?,?,?,?,?)`)
      .run(revisionId,id,revisionNumber,idempotencyKey,requestFingerprint,currency,issueDate,validUntil,
        subtotal,discount,tax,shipping,total,payment,delivery,actor.sub,now);
    const insertLine = db.prepare(`INSERT INTO quotation_lines(id,revision_id,line_number,description,quantity,unit,
      unit_price_minor_units,tax_minor_units,line_total_minor_units) VALUES(?,?,?,?,?,?,?,?,?)`);
    normalizedLines.forEach((line,index) => insertLine.run(randomUUID(),revisionId,index+1,line.description,
      line.quantity,line.unit,line.unitPriceMinorUnits,line.taxMinorUnits,line.lineTotalMinorUnits));
    db.prepare("UPDATE quotations SET latest_revision_number=?,status='issued',updated_at=? WHERE id=?")
      .run(revisionNumber,now,id);
    db.prepare("UPDATE order_inquiries SET status='quoted',updated_by=?,updated_at=? WHERE id=?")
      .run(actor.sub,now,inquiryId);
    db.prepare(`INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at)
      VALUES(?,?,?,?,?,?)`).run(randomUUID(),"inquiry.status.updated","order_inquiry",inquiryId,
        JSON.stringify({actor_id:actor.sub,status:"quoted",quotation_id:id}),now);
    db.prepare(`INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at)
      VALUES(?,?,?,?,?,?)`).run(randomUUID(),"quotation.revision.issued","quotation",id,
        JSON.stringify({actor_id:actor.sub,revision_id:revisionId,revision_number:revisionNumber,inquiry_id:inquiryId}),now);
    const result = readQuotation(db,id);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function getQuotation(input, options = {}) {
  const { actorSession,quotationId } = input ?? {};
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  const actor = currentActor(db,actorSession);
  const quote = readQuotation(db,quotationId);
  if (!quote) throw new Error("quotation_not_found");
  const inquiry = db.prepare("SELECT scope_id FROM order_inquiries WHERE id=?").get(quote.inquiryId);
  assertQuotationReadAccess(actor,quote,inquiry);
  return quote;
}

export function decideQuotation(input, options = {}) {
  const { actorSession,quotationId,revisionNumber,decision,channel="customer_portal" } = input ?? {};
  if (!["accepted","rejected"].includes(decision)) throw new Error("invalid_quotation_decision");
  const decisionChannel = cleanText(channel,"invalid_quotation_channel",40);
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const actor = currentActor(db,actorSession);
    const quote = db.prepare("SELECT * FROM quotations WHERE id=?").get(quotationId);
    if (!quote) throw new Error("quotation_not_found");
    const inquiry = db.prepare("SELECT customer_user_id,scope_id FROM order_inquiries WHERE id=?").get(quote.inquiry_id);
    const isCustomer = quote.customer_user_id && quote.customer_user_id === actor.sub;
    if (!isCustomer) throw new Error("forbidden");
    const latest = db.prepare("SELECT * FROM quotation_revisions WHERE quotation_id=? AND revision_number=?")
      .get(quotationId,quote.latest_revision_number);
    if (!latest || latest.status !== "issued") throw new Error("quotation_already_decided");
    if (revisionNumber !== undefined && revisionNumber !== latest.revision_number) throw new Error("stale_quotation_revision");
    const now = options.now instanceof Date ? options.now : new Date();
    const today = now.toISOString().slice(0,10);
    if (latest.valid_until < today) {
      db.prepare("UPDATE quotation_revisions SET status='expired' WHERE id=?").run(latest.id);
      db.prepare("UPDATE quotations SET status='expired',updated_at=? WHERE id=?").run(now.toISOString(),quotationId);
      db.prepare(`INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at)
        VALUES(?,?,?,?,?,?)`).run(randomUUID(),"quotation.expired","quotation",quotationId,
          JSON.stringify({actor_id:actor.sub,revision_id:latest.id,revision_number:latest.revision_number}),now.toISOString());
      db.exec("COMMIT");
      throw new Error("quotation_expired");
    }
    db.prepare(`INSERT INTO quotation_decisions(id,quotation_id,revision_id,decision,actor_id,channel,decided_at)
      VALUES(?,?,?,?,?,?,?)`).run(randomUUID(),quotationId,latest.id,decision,actor.sub,decisionChannel,now.toISOString());
    db.prepare("UPDATE quotation_revisions SET status=? WHERE id=?").run(decision,latest.id);
    db.prepare("UPDATE quotations SET status=?,updated_at=? WHERE id=?").run(decision,now.toISOString(),quotationId);
    const inquiryUpdate = db.prepare("UPDATE order_inquiries SET status=?,updated_by=?,updated_at=? WHERE id=? AND status='quoted'")
      .run(decision,actor.sub,now.toISOString(),quote.inquiry_id);
    if (inquiryUpdate.changes !== 1) throw new Error("inquiry_quote_state_conflict");
    db.prepare(`INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at)
      VALUES(?,?,?,?,?,?)`).run(randomUUID(),"inquiry.status.updated","order_inquiry",quote.inquiry_id,
        JSON.stringify({actor_id:actor.sub,status:decision,quotation_id:quotationId}),now.toISOString());
    db.prepare(`INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at)
      VALUES(?,?,?,?,?,?)`).run(randomUUID(),"quotation."+decision,"quotation",quotationId,
        JSON.stringify({actor_id:actor.sub,revision_id:latest.id,revision_number:latest.revision_number,channel:decisionChannel}),now.toISOString());
    const result = readQuotation(db,quotationId);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    if (String(error?.message ?? "") === "quotation_expired") throw error;
    db.exec("ROLLBACK");
    throw error;
  }
}
