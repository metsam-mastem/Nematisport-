import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initializeAiReceptionistSchema } from "./ai-receptionist/store.mjs";

const databases = new Map();
const SCHEMA = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA busy_timeout = 5000;
CREATE TABLE IF NOT EXISTS order_inquiries (
 id TEXT PRIMARY KEY, customer_name TEXT NOT NULL CHECK(length(customer_name) BETWEEN 2 AND 120),
 phone TEXT NOT NULL CHECK(length(phone) BETWEEN 8 AND 24), email TEXT,
 inquiry_type TEXT NOT NULL CHECK(inquiry_type IN ('apparel_custom','print_job','wholesale')),
 quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 100000),
 details TEXT NOT NULL CHECK(length(details) BETWEEN 10 AND 5000),
 customer_user_id TEXT, scope_id TEXT, manager_note TEXT, updated_by TEXT, updated_at TEXT,
 status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
 id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name_fa TEXT NOT NULL, name_en TEXT NOT NULL,
 description_fa TEXT, category TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS product_variants (
 id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
 sku TEXT NOT NULL UNIQUE, size TEXT, color TEXT, price_toman INTEGER NOT NULL CHECK(price_toman >= 0),
 stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK(stock_quantity >= 0),
 is_active INTEGER NOT NULL DEFAULT 0 CHECK(is_active IN (0,1))
);
CREATE INDEX IF NOT EXISTS product_variants_product_idx ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS products_status_category_idx ON products(status, category);
CREATE TABLE IF NOT EXISTS commerce_orders (
 id TEXT PRIMARY KEY, order_number TEXT NOT NULL UNIQUE, idempotency_key TEXT NOT NULL UNIQUE,
 request_fingerprint TEXT,
 customer_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, address TEXT, notes TEXT,
 subtotal_toman INTEGER NOT NULL CHECK(subtotal_toman >= 0), shipping_toman INTEGER NOT NULL DEFAULT 0,
 total_toman INTEGER NOT NULL CHECK(total_toman = subtotal_toman + shipping_toman),
 customer_user_id TEXT,
 status TEXT NOT NULL DEFAULT 'pending_payment', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS commerce_order_items (
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES commerce_orders(id) ON DELETE RESTRICT,
 variant_id TEXT REFERENCES product_variants(id) ON DELETE SET NULL, product_name_snapshot TEXT NOT NULL,
 sku_snapshot TEXT, size_snapshot TEXT, color_snapshot TEXT, scope_id_snapshot TEXT,
 production_status TEXT NOT NULL DEFAULT 'pending', production_note TEXT, production_updated_by TEXT, production_updated_at TEXT,
 unit_price_toman INTEGER NOT NULL, quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 1000),
 line_total_toman INTEGER NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payment_transactions (
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES commerce_orders(id) ON DELETE RESTRICT,
 provider TEXT NOT NULL, provider_reference TEXT, amount_toman INTEGER NOT NULL CHECK(amount_toman > 0),
 status TEXT NOT NULL DEFAULT 'initiated', idempotency_key TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, verified_at TEXT
);
CREATE TABLE IF NOT EXISTS rate_limits (
 scope TEXT NOT NULL, key_hash TEXT NOT NULL, count INTEGER NOT NULL, reset_at INTEGER NOT NULL,
 PRIMARY KEY(scope,key_hash)
);
CREATE TABLE IF NOT EXISTS audit_events (
 id TEXT PRIMARY KEY, event_type TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL,
 payload_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cart_checkout_requests (
 id TEXT PRIMARY KEY, request_number TEXT NOT NULL UNIQUE, idempotency_key TEXT NOT NULL UNIQUE,
 request_fingerprint TEXT,
 customer_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, address TEXT, notes TEXT,
 subtotal_toman INTEGER NOT NULL CHECK(subtotal_toman >= 0), customer_user_id TEXT,
 status TEXT NOT NULL DEFAULT 'pending_confirmation', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS cart_checkout_request_items (
 id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES cart_checkout_requests(id) ON DELETE RESTRICT,
 variant_id TEXT REFERENCES product_variants(id) ON DELETE SET NULL, product_name_snapshot TEXT NOT NULL,
 sku_snapshot TEXT, size_snapshot TEXT, color_snapshot TEXT, scope_id_snapshot TEXT,
 review_status TEXT NOT NULL DEFAULT 'pending', review_note TEXT, reviewed_by TEXT, reviewed_at TEXT,
 unit_price_toman INTEGER NOT NULL, quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 1000),
 line_total_toman INTEGER NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS catalog_decisions (
 id TEXT PRIMARY KEY,
 candidate_id TEXT NOT NULL CHECK(length(candidate_id) BETWEEN 1 AND 160),
 stage TEXT NOT NULL CHECK(stage IN ('commercial','inventory','media_rights','catalog')),
 revision INTEGER NOT NULL CHECK(revision > 0),
 status TEXT NOT NULL CHECK(status IN ('approved','rejected')),
 actor_id TEXT NOT NULL CHECK(length(actor_id) BETWEEN 1 AND 200),
 evidence_ref TEXT,
 note TEXT,
 created_at TEXT NOT NULL,
 UNIQUE(candidate_id,stage,revision),
 CHECK(status <> 'approved' OR (evidence_ref IS NOT NULL AND length(trim(evidence_ref)) > 0))
);
CREATE INDEX IF NOT EXISTS catalog_decisions_candidate_idx ON catalog_decisions(candidate_id,stage,revision DESC);
CREATE TRIGGER IF NOT EXISTS catalog_decisions_no_update
 BEFORE UPDATE ON catalog_decisions BEGIN SELECT RAISE(ABORT,'catalog_decision_immutable'); END;
CREATE TRIGGER IF NOT EXISTS catalog_decisions_no_delete
 BEFORE DELETE ON catalog_decisions BEGIN SELECT RAISE(ABORT,'catalog_decision_immutable'); END;

CREATE TABLE IF NOT EXISTS catalog_import_queue (
 id TEXT PRIMARY KEY,
 fingerprint TEXT NOT NULL UNIQUE CHECK(length(fingerprint)=64),
 source_ref TEXT NOT NULL CHECK(length(source_ref) BETWEEN 1 AND 500),
 state TEXT NOT NULL CHECK(state IN ('imported','needs_review','verified','approved','published','rejected')),
 revision INTEGER NOT NULL CHECK(revision>0),
 created_by TEXT NOT NULL CHECK(length(created_by) BETWEEN 1 AND 200),
 updated_by TEXT,
 note TEXT,
 payload_json TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS catalog_import_queue_state_updated_idx ON catalog_import_queue(state,updated_at DESC);
CREATE TABLE IF NOT EXISTS catalog_import_queue_events (
 id TEXT PRIMARY KEY,
 queue_id TEXT NOT NULL REFERENCES catalog_import_queue(id) ON DELETE RESTRICT,
 revision INTEGER NOT NULL CHECK(revision>0),
 from_state TEXT,
 to_state TEXT NOT NULL CHECK(to_state IN ('imported','needs_review','verified','approved','published','rejected')),
 actor_id TEXT NOT NULL CHECK(length(actor_id) BETWEEN 1 AND 200),
 note TEXT,
 payload_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL,
 UNIQUE(queue_id,revision)
);
CREATE INDEX IF NOT EXISTS catalog_import_queue_events_queue_idx ON catalog_import_queue_events(queue_id,revision);
CREATE TRIGGER IF NOT EXISTS catalog_import_queue_events_no_update
 BEFORE UPDATE ON catalog_import_queue_events BEGIN SELECT RAISE(ABORT,'catalog_import_event_immutable'); END;
CREATE TRIGGER IF NOT EXISTS catalog_import_queue_events_no_delete
 BEFORE DELETE ON catalog_import_queue_events BEGIN SELECT RAISE(ABORT,'catalog_import_event_immutable'); END;


`;

export function getDatabasePath() {
  return resolve(process.env.NEMATISPORT_DB_PATH || ".local-data/nematisport.sqlite");
}
export function openLocalDatabase(filename = getDatabasePath()) {
  const path = resolve(filename);
  if (databases.has(path)) return databases.get(path);
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(SCHEMA);
  const migrations = [
    ["commerce_orders","request_fingerprint","TEXT"],
    ["cart_checkout_requests","request_fingerprint","TEXT"],
    ["commerce_orders","customer_user_id","TEXT"],
    ["cart_checkout_requests","customer_user_id","TEXT"],
    ["order_inquiries","customer_user_id","TEXT"],
    ["order_inquiries","scope_id","TEXT"],
    ["commerce_order_items","scope_id_snapshot","TEXT"],
    ["cart_checkout_request_items","scope_id_snapshot","TEXT"],
    ["order_inquiries","manager_note","TEXT"],
    ["order_inquiries","updated_by","TEXT"],
    ["order_inquiries","updated_at","TEXT"],
    ["commerce_order_items","production_status","TEXT NOT NULL DEFAULT 'pending'"],
    ["commerce_order_items","production_note","TEXT"],
    ["commerce_order_items","production_updated_by","TEXT"],
    ["commerce_order_items","production_updated_at","TEXT"],
    ["cart_checkout_request_items","review_status","TEXT NOT NULL DEFAULT 'pending'"],
    ["cart_checkout_request_items","review_note","TEXT"],
    ["cart_checkout_request_items","reviewed_by","TEXT"],
    ["cart_checkout_request_items","reviewed_at","TEXT"],
  ];
  for (const [table,column,type] of migrations) {
    const columns=db.prepare(`PRAGMA table_info(${table})`).all();
    if(!columns.some((entry)=>entry.name===column))db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
  db.exec("CREATE INDEX IF NOT EXISTS order_inquiries_owner_scope_idx ON order_inquiries(customer_user_id,scope_id,created_at)");
  db.exec("CREATE INDEX IF NOT EXISTS commerce_orders_owner_idx ON commerce_orders(customer_user_id,created_at)");
  db.exec("CREATE INDEX IF NOT EXISTS cart_requests_owner_idx ON cart_checkout_requests(customer_user_id,created_at)");
  db.exec("CREATE INDEX IF NOT EXISTS cart_request_items_scope_idx ON cart_checkout_request_items(scope_id_snapshot,request_id)");
  db.exec("CREATE INDEX IF NOT EXISTS commerce_order_items_scope_idx ON commerce_order_items(scope_id_snapshot,order_id)");
  initializeAiReceptionistSchema(db);
  databases.set(path, db);
  return db;
}
export function closeLocalDatabase(filename = getDatabasePath()) {
  const path = resolve(filename), db = databases.get(path);
  if (db) { db.close(); databases.delete(path); }
}
export function saveOrderInquiry(value, filename, customerUserId = null, aiConversationId = null, aiConsent = false) {
  const db = openLocalDatabase(filename), id = randomUUID(), createdAt = new Date().toISOString();
  const scopeId={apparel_custom:"sportswear",print_job:"print",wholesale:"wholesale"}[value.inquiry_type]??null;
  db.prepare("INSERT INTO order_inquiries(id,customer_name,phone,email,inquiry_type,quantity,details,customer_user_id,scope_id,ai_conversation_id,ai_consent_recorded,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,'pending',?)")
    .run(id,value.customer_name,value.phone,value.email??null,value.inquiry_type,value.quantity,value.details,customerUserId,scopeId,aiConversationId,aiConsent?1:0,createdAt);
  db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)")
    .run(randomUUID(),"inquiry.created","order_inquiry",id,JSON.stringify({inquiry_type:value.inquiry_type,quantity:value.quantity}),createdAt);
  return { id, created_at: createdAt };
}
export function listActiveProducts(filename) {
  const rows = openLocalDatabase(filename).prepare(`
    SELECT p.id,p.slug,p.name_fa,p.name_en,p.description_fa,p.category,
      v.id AS variant_id,v.sku,v.size,v.color,v.price_toman,v.stock_quantity
    FROM products p LEFT JOIN product_variants v ON v.product_id=p.id AND v.is_active=1
    WHERE p.status='active' ORDER BY p.name_fa,v.sku
  `).all();
  const products = new Map();
  for (const row of rows) {
    if (!products.has(row.id)) products.set(row.id,{id:row.id,slug:row.slug,name_fa:row.name_fa,name_en:row.name_en,description_fa:row.description_fa,category:row.category,product_variants:[]});
    if (row.variant_id) products.get(row.id).product_variants.push({id:row.variant_id,sku:row.sku,size:row.size,color:row.color,price_toman:row.price_toman,stock_quantity:row.stock_quantity});
  }
  return [...products.values()];
}
export function consumeRateLimit(scope,key,limit,windowMs,filename) {
  const db=openLocalDatabase(filename), keyHash=createHash("sha256").update(String(key||"local")).digest("hex"), now=Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    const current=db.prepare("SELECT count,reset_at FROM rate_limits WHERE scope=? AND key_hash=?").get(scope,keyHash);
    if (!current || current.reset_at<=now) {
      db.prepare("INSERT INTO rate_limits(scope,key_hash,count,reset_at) VALUES(?,?,1,?) ON CONFLICT(scope,key_hash) DO UPDATE SET count=1,reset_at=excluded.reset_at").run(scope,keyHash,now+windowMs);
      db.exec("COMMIT"); return true;
    }
    if (current.count>=limit) { db.exec("COMMIT"); return false; }
    db.prepare("UPDATE rate_limits SET count=count+1 WHERE scope=? AND key_hash=?").run(scope,keyHash);
    db.exec("COMMIT"); return true;
  } catch(error) { db.exec("ROLLBACK"); throw error; }
}
function createRequestFingerprint(input,customerUserId=null) {
  const items = (Array.isArray(input.items) ? input.items : [])
    .map((item) => ({
      variantId: String(item.variantId ?? ""),
      quantity: Number(item.quantity),
    }))
    .sort((a, b) => (a.variantId < b.variantId ? -1 : a.variantId > b.variantId ? 1 : a.quantity - b.quantity));
  const payload = {
    customerName: String(input.customerName ?? "").trim(),
    phone: String(input.phone ?? "").trim(),
    email: String(input.email ?? "").trim(),
    address: String(input.address ?? "").trim(),
    notes: String(input.notes ?? "").trim(),
    items,
  };
  if(customerUserId)payload.customerUserId=customerUserId;
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function createCommerceOrder(input,filename,customerUserId=null) {
  const db=openLocalDatabase(filename), fingerprint=createRequestFingerprint(input,customerUserId);
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing=db.prepare("SELECT id,order_number,total_toman,status,request_fingerprint,customer_user_id FROM commerce_orders WHERE idempotency_key=?").get(input.idempotencyKey);
    if (existing) {
      if (!existing.request_fingerprint) throw new Error("idempotency_key_payload_unverifiable");
      if (existing.customer_user_id !== customerUserId || existing.request_fingerprint !== fingerprint) throw new Error("idempotency_key_payload_mismatch");
      db.exec("COMMIT"); return {...existing,reused:true};
    }
    let subtotal=0; const lines=[];
    for (const item of input.items) {
      const variant=db.prepare(`SELECT v.id,v.sku,v.size,v.color,v.price_toman,v.stock_quantity,p.name_fa,p.category AS scopeId
        FROM product_variants v JOIN products p ON p.id=v.product_id
        WHERE v.id=? AND v.is_active=1 AND p.status='active'`).get(item.variantId);
      if (!variant) throw new Error("variant_unavailable");
      if (variant.stock_quantity<item.quantity) throw new Error("insufficient_stock");
      db.prepare("UPDATE product_variants SET stock_quantity=stock_quantity-? WHERE id=?").run(item.quantity,item.variantId);
      const lineTotal=variant.price_toman*item.quantity; subtotal+=lineTotal;
      if (!Number.isSafeInteger(subtotal)) throw new Error("order_total_overflow");
      lines.push({...variant,quantity:item.quantity,lineTotal});
    }
    const id=randomUUID(), orderNumber=`NS-${new Date().toISOString().slice(2,10).replace(/-/g,"")}-${randomUUID().replace(/-/g,"").slice(0,8).toUpperCase()}`, createdAt=new Date().toISOString(), shipping=0;
    db.prepare("INSERT INTO commerce_orders(id,order_number,idempotency_key,request_fingerprint,customer_name,phone,email,address,notes,subtotal_toman,shipping_toman,total_toman,customer_user_id,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?, 'pending_payment',?)")
      .run(id,orderNumber,input.idempotencyKey,fingerprint,input.customerName.trim(),input.phone.trim(),input.email?.trim()||null,input.address?.trim()||null,input.notes?.trim()||null,subtotal,shipping,subtotal+shipping,customerUserId,createdAt);
    const insertLine=db.prepare("INSERT INTO commerce_order_items(id,order_id,variant_id,product_name_snapshot,sku_snapshot,size_snapshot,color_snapshot,scope_id_snapshot,unit_price_toman,quantity,line_total_toman,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)");
    for (const line of lines) insertLine.run(randomUUID(),id,line.id,line.name_fa,line.sku,line.size,line.color,line.scopeId,line.price_toman,line.quantity,line.lineTotal,createdAt);
    db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)")
      .run(randomUUID(),"order.created","commerce_order",id,JSON.stringify({order_number:orderNumber,total_toman:subtotal+shipping}),createdAt);
    db.exec("COMMIT");
    return {id,order_number:orderNumber,total_toman:subtotal+shipping,status:"pending_payment",reused:false};
  } catch(error) { db.exec("ROLLBACK"); throw error; }
}

/** Records a cart purchase request without reserving stock or initiating payment. */
export function createCartCheckoutRequest(input, filename, customerUserId = null) {
  const db = openLocalDatabase(filename), fingerprint = createRequestFingerprint(input,customerUserId);
  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db.prepare("SELECT id,request_number,subtotal_toman,status,request_fingerprint,customer_user_id FROM cart_checkout_requests WHERE idempotency_key=?").get(input.idempotencyKey);
    if (existing) {
      if (!existing.request_fingerprint) throw new Error("idempotency_key_payload_unverifiable");
      if (existing.customer_user_id !== customerUserId || existing.request_fingerprint !== fingerprint) throw new Error("idempotency_key_payload_mismatch");
      db.exec("COMMIT");
      return { ...existing, total_toman: existing.subtotal_toman, reused: true };
    }
    const quantities = new Map();
    for (const item of input.items) quantities.set(item.variantId, (quantities.get(item.variantId) || 0) + item.quantity);
    if (quantities.size < 1 || quantities.size > 30) throw new Error("invalid_checkout_input");
    let subtotal = 0;
    const lines = [];
    for (const [variantId, quantity] of quantities) {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) throw new Error("invalid_checkout_input");
      const variant = db.prepare("SELECT v.id,v.sku,v.size,v.color,v.price_toman,v.stock_quantity,p.name_fa,p.category AS scopeId FROM product_variants v JOIN products p ON p.id=v.product_id WHERE v.id=? AND v.is_active=1 AND p.status='active'").get(variantId);
      if (!variant) throw new Error("variant_unavailable");
      if (variant.stock_quantity < quantity) throw new Error("insufficient_stock");
      const lineTotal = variant.price_toman * quantity;
      subtotal += lineTotal;
      if (!Number.isSafeInteger(lineTotal) || !Number.isSafeInteger(subtotal)) throw new Error("order_total_overflow");
      lines.push({ ...variant, quantity, lineTotal });
    }
    const id = randomUUID();
    const requestNumber = "NSR-" + new Date().toISOString().slice(2,10).replace(/-/g,"") + "-" + randomUUID().replace(/-/g,"").slice(0,8).toUpperCase();
    const createdAt = new Date().toISOString();
    db.prepare("INSERT INTO cart_checkout_requests(id,request_number,idempotency_key,request_fingerprint,customer_name,phone,email,address,notes,subtotal_toman,customer_user_id,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?, 'pending_confirmation',?)").run(
      id,requestNumber,input.idempotencyKey,fingerprint,input.customerName.trim(),input.phone.trim(),input.email?.trim()||null,input.address?.trim()||null,input.notes?.trim()||null,subtotal,customerUserId,createdAt
    );
    const insertLine = db.prepare("INSERT INTO cart_checkout_request_items(id,request_id,variant_id,product_name_snapshot,sku_snapshot,size_snapshot,color_snapshot,scope_id_snapshot,unit_price_toman,quantity,line_total_toman,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)");
    for (const line of lines) insertLine.run(randomUUID(),id,line.id,line.name_fa,line.sku,line.size,line.color,line.scopeId,line.price_toman,line.quantity,line.lineTotal,createdAt);
    db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)").run(
      randomUUID(),"cart_checkout.requested","cart_checkout_request",id,JSON.stringify({request_number:requestNumber,subtotal_toman:subtotal,line_count:lines.length}),createdAt
    );
    db.exec("COMMIT");
    return { id, request_number: requestNumber, total_toman: subtotal, status: "pending_confirmation", reused: false };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}


function cleanScopeIds(scopeIds){
 if(!Array.isArray(scopeIds))return [];
 return [...new Set(scopeIds.filter(x=>typeof x==="string"&&x.trim().length>0&&x.length<=120))].slice(0,20);
}
export function listCustomerCheckoutRequests(userId,filename){
 if(typeof userId!=="string"||!userId)return [];
 const db=openLocalDatabase(filename),rows=db.prepare("SELECT id,request_number,subtotal_toman,status,created_at FROM cart_checkout_requests WHERE customer_user_id=? ORDER BY created_at DESC LIMIT 50").all(userId);
 const items=db.prepare("SELECT product_name_snapshot,sku_snapshot,size_snapshot,color_snapshot,scope_id_snapshot,unit_price_toman,quantity,line_total_toman FROM cart_checkout_request_items WHERE request_id=? ORDER BY rowid");
 return rows.map(row=>({...row,items:items.all(row.id).map(item=>({...item}))}));
}
export function listCustomerOrders(userId,filename){
 if(typeof userId!=="string"||!userId)return [];
 const db=openLocalDatabase(filename),rows=db.prepare("SELECT id,order_number,total_toman,status,created_at FROM commerce_orders WHERE customer_user_id=? ORDER BY created_at DESC LIMIT 50").all(userId);
 const items=db.prepare("SELECT product_name_snapshot,sku_snapshot,size_snapshot,color_snapshot,scope_id_snapshot,unit_price_toman,quantity,line_total_toman FROM commerce_order_items WHERE order_id=? ORDER BY rowid");
 return rows.map(row=>({...row,items:items.all(row.id).map(item=>({...item}))}));
}
export function listCustomerInquiries(userId,filename){
 if(typeof userId!=="string"||!userId)return [];
 return openLocalDatabase(filename).prepare("SELECT id,inquiry_type,quantity,details,status,created_at FROM order_inquiries WHERE customer_user_id=? ORDER BY created_at DESC LIMIT 50").all(userId).map(row=>({...row}));
}
/** Manager views include only line items matching assigned product-category scopes. */
export function listManagerCheckoutRequests(scopeIds,filename){
 const scopes=cleanScopeIds(scopeIds);if(!scopes.length)return [];
 const db=openLocalDatabase(filename),marks=scopes.map(()=>"?").join(",");
 const rows=db.prepare(`SELECT r.id,r.request_number,r.customer_name,r.phone,r.created_at,
  (SELECT CASE WHEN SUM(i.review_status='pending')>0 AND SUM(i.review_status IN ('accepted','rejected'))>0 THEN 'partially_reviewed'
   WHEN SUM(i.review_status='pending')>0 THEN 'pending_confirmation'
   WHEN SUM(i.review_status='accepted')>0 AND SUM(i.review_status='rejected')>0 THEN 'partially_accepted'
   WHEN SUM(i.review_status='accepted')>0 THEN 'accepted' ELSE 'rejected' END
   FROM cart_checkout_request_items i WHERE i.request_id=r.id AND i.scope_id_snapshot IN (${marks})) AS scope_status,
  (SELECT COALESCE(SUM(i.line_total_toman),0) FROM cart_checkout_request_items i WHERE i.request_id=r.id AND i.scope_id_snapshot IN (${marks})) AS scoped_subtotal_toman
  FROM cart_checkout_requests r WHERE EXISTS(SELECT 1 FROM cart_checkout_request_items x WHERE x.request_id=r.id AND x.scope_id_snapshot IN (${marks}))
  ORDER BY r.created_at DESC LIMIT 50`).all(...scopes,...scopes,...scopes);
 const items=db.prepare(`SELECT id,product_name_snapshot,sku_snapshot,size_snapshot,color_snapshot,scope_id_snapshot,review_status,review_note,unit_price_toman,quantity,line_total_toman FROM cart_checkout_request_items WHERE request_id=? AND scope_id_snapshot IN (${marks}) ORDER BY rowid`);
 return rows.map(row=>({...row,items:items.all(row.id,...scopes).map(item=>({...item}))}));
}
export function listManagerOrders(scopeIds,filename){
 const scopes=cleanScopeIds(scopeIds);if(!scopes.length)return [];
 const db=openLocalDatabase(filename),marks=scopes.map(()=>"?").join(",");
 const rows=db.prepare(`SELECT o.id,o.order_number,o.customer_name,o.phone,o.status,o.created_at,
  (SELECT COALESCE(SUM(i.line_total_toman),0) FROM commerce_order_items i WHERE i.order_id=o.id AND i.scope_id_snapshot IN (${marks})) AS scoped_total_toman
  FROM commerce_orders o WHERE EXISTS(SELECT 1 FROM commerce_order_items x WHERE x.order_id=o.id AND x.scope_id_snapshot IN (${marks}))
  ORDER BY o.created_at DESC LIMIT 50`).all(...scopes,...scopes);
 const items=db.prepare(`SELECT id,product_name_snapshot,sku_snapshot,size_snapshot,color_snapshot,scope_id_snapshot,production_status,production_note,unit_price_toman,quantity,line_total_toman FROM commerce_order_items WHERE order_id=? AND scope_id_snapshot IN (${marks}) ORDER BY rowid`);
 return rows.map(row=>({...row,items:items.all(row.id,...scopes).map(item=>({...item}))}));
}
export function listManagerInquiries(scopeIds,filename){
 const scopes=cleanScopeIds(scopeIds);if(!scopes.length)return [];
 const marks=scopes.map(()=>"?").join(",");
 return openLocalDatabase(filename).prepare(`SELECT id,customer_name,phone,inquiry_type,quantity,details,status,scope_id,manager_note,updated_by,updated_at,created_at
  FROM order_inquiries WHERE scope_id IN (${marks}) ORDER BY created_at DESC LIMIT 50`).all(...scopes).map(row=>({...row}));
}

function cleanManagerNote(note){
 if(note===undefined||note===null)return null;
 if(typeof note!=="string")throw new Error("invalid_manager_note");
 return note.trim().slice(0,1000)||null;
}
export function updateManagerRequestItemReview(requestId,itemId,status,note,scopeIds,actorId,filename){
 const scopes=cleanScopeIds(scopeIds);
 if(!scopes.length||typeof actorId!=="string"||!actorId)throw new Error("forbidden");
 if(status!=="accepted"&&status!=="rejected")throw new Error("invalid_review_status");
 const managerNote=cleanManagerNote(note),db=openLocalDatabase(filename),now=new Date().toISOString();
 db.exec("BEGIN IMMEDIATE");
 try{
  const row=db.prepare("SELECT i.id,i.review_status,i.scope_id_snapshot FROM cart_checkout_request_items i JOIN cart_checkout_requests r ON r.id=i.request_id WHERE i.id=? AND r.id=?").get(itemId,requestId);
  if(!row)throw new Error("request_item_not_found");
  if(!scopes.includes(row.scope_id_snapshot))throw new Error("forbidden_scope");
  if(row.review_status!=="pending")throw new Error("invalid_review_transition");
  db.prepare("UPDATE cart_checkout_request_items SET review_status=?,review_note=?,reviewed_by=?,reviewed_at=? WHERE id=?")
   .run(status,managerNote,actorId,now,itemId);
  const counts=db.prepare("SELECT SUM(review_status='pending') AS pending,SUM(review_status='accepted') AS accepted,SUM(review_status='rejected') AS rejected FROM cart_checkout_request_items WHERE request_id=?").get(requestId);
  let requestStatus="pending_confirmation";
  if(counts.pending>0&&(counts.accepted>0||counts.rejected>0))requestStatus="partially_reviewed";
  else if(counts.pending===0&&counts.accepted>0&&counts.rejected>0)requestStatus="partially_accepted";
  else if(counts.pending===0&&counts.accepted>0)requestStatus="accepted";
  else if(counts.pending===0&&counts.rejected>0)requestStatus="rejected";
  db.prepare("UPDATE cart_checkout_requests SET status=? WHERE id=?").run(requestStatus,requestId);
  db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)")
   .run(randomUUID(),"checkout.request_item.reviewed","cart_checkout_request_item",itemId,JSON.stringify({actor_id:actorId,request_id:requestId,status,scope_id:row.scope_id_snapshot,request_status:requestStatus}),now);
  const scopeMarks=scopes.map(()=>" ? ").join(",");
  const scopedCounts=db.prepare(`SELECT SUM(review_status='pending') AS pending,SUM(review_status='accepted') AS accepted,SUM(review_status='rejected') AS rejected FROM cart_checkout_request_items WHERE request_id=? AND scope_id_snapshot IN (${scopeMarks})`).get(requestId,...scopes);
  let scopeStatus="pending_confirmation";
  if(scopedCounts.pending>0&&(scopedCounts.accepted>0||scopedCounts.rejected>0))scopeStatus="partially_reviewed";
  else if(scopedCounts.pending===0&&scopedCounts.accepted>0&&scopedCounts.rejected>0)scopeStatus="partially_accepted";
  else if(scopedCounts.pending===0&&scopedCounts.accepted>0)scopeStatus="accepted";
  else if(scopedCounts.pending===0&&scopedCounts.rejected>0)scopeStatus="rejected";
  db.exec("COMMIT");return {itemId,reviewStatus:status,scopeStatus};
 }catch(error){db.exec("ROLLBACK");throw error;}
}
const INQUIRY_TRANSITIONS={
 pending:["in_review","rejected"],
 in_review:["quoted","rejected"],
 quoted:["accepted","rejected"],
 accepted:["completed"],
 rejected:[],
 completed:[],
};
export function updateManagerInquiryStatus(inquiryId,status,note,scopeIds,actorId,filename){
 const scopes=cleanScopeIds(scopeIds);
 if(!scopes.length||typeof actorId!=="string"||!actorId)throw new Error("forbidden");
 const managerNote=cleanManagerNote(note),db=openLocalDatabase(filename),now=new Date().toISOString();
 db.exec("BEGIN IMMEDIATE");
 try{
  const row=db.prepare("SELECT id,status,scope_id FROM order_inquiries WHERE id=?").get(inquiryId);
  if(!row)throw new Error("inquiry_not_found");
  if(!scopes.includes(row.scope_id))throw new Error("forbidden_scope");
  if(!(INQUIRY_TRANSITIONS[row.status]??[]).includes(status))throw new Error("invalid_inquiry_transition");
  db.prepare("UPDATE order_inquiries SET status=?,manager_note=COALESCE(?,manager_note),updated_by=?,updated_at=? WHERE id=?")
   .run(status,managerNote,actorId,now,inquiryId);
  db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)")
   .run(randomUUID(),"inquiry.status.updated","order_inquiry",inquiryId,JSON.stringify({actor_id:actorId,status,scope_id:row.scope_id}),now);
  db.exec("COMMIT");return {inquiryId,status};
 }catch(error){db.exec("ROLLBACK");throw error;}
}
const PRODUCTION_TRANSITIONS={
 pending:["queued"],
 queued:["in_production"],
 in_production:["quality_check"],
 quality_check:["ready"],
 ready:["dispatched"],
 dispatched:[],
};
export function updateManagerProductionStatus(orderId,itemId,status,note,scopeIds,actorId,filename){
 const scopes=cleanScopeIds(scopeIds);
 if(!scopes.length||typeof actorId!=="string"||!actorId)throw new Error("forbidden");
 const managerNote=cleanManagerNote(note),db=openLocalDatabase(filename),now=new Date().toISOString();
 db.exec("BEGIN IMMEDIATE");
 try{
  const row=db.prepare("SELECT i.id,i.production_status,i.scope_id_snapshot,o.status AS order_status FROM commerce_order_items i JOIN commerce_orders o ON o.id=i.order_id WHERE i.id=? AND o.id=?").get(itemId,orderId);
  if(!row)throw new Error("order_item_not_found");
  if(!scopes.includes(row.scope_id_snapshot))throw new Error("forbidden_scope");
  if(row.order_status!=="paid")throw new Error("order_not_paid");
  if(!(PRODUCTION_TRANSITIONS[row.production_status]??[]).includes(status))throw new Error("invalid_production_transition");
  db.prepare("UPDATE commerce_order_items SET production_status=?,production_note=COALESCE(?,production_note),production_updated_by=?,production_updated_at=? WHERE id=?")
   .run(status,managerNote,actorId,now,itemId);
  db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)")
   .run(randomUUID(),"order.production.status.updated","commerce_order_item",itemId,JSON.stringify({actor_id:actorId,order_id:orderId,status,scope_id:row.scope_id_snapshot}),now);
  db.exec("COMMIT");return {itemId,productionStatus:status};
 }catch(error){db.exec("ROLLBACK");throw error;}
}



const CATALOG_DECISION_STAGES = new Set(["commercial","inventory","media_rights","catalog"]);
export function recordCatalogDecision(candidateId,stage,status,actorId,evidenceRef=null,note=null,filename){
 const candidate=typeof candidateId==="string"?candidateId.trim():"";
 const actor=typeof actorId==="string"?actorId.trim():"";
 const evidence=typeof evidenceRef==="string"?evidenceRef.trim()||null:null;
 const cleanNote=cleanManagerNote(note);
 if(!candidate||candidate.length>160)throw new Error("invalid_catalog_candidate");
 if(!CATALOG_DECISION_STAGES.has(stage))throw new Error("invalid_catalog_stage");
 if(status!=="approved"&&status!=="rejected")throw new Error("invalid_catalog_decision");
 if(!actor||actor.length>200)throw new Error("invalid_catalog_actor");
 if(status==="approved"&&!evidence)throw new Error("catalog_evidence_required");
 if(evidence&&evidence.length>500)throw new Error("invalid_catalog_evidence");
 const db=openLocalDatabase(filename),now=new Date().toISOString();
 db.exec("BEGIN IMMEDIATE");
 try{
  const current=db.prepare("SELECT COALESCE(MAX(revision),0) AS revision FROM catalog_decisions WHERE candidate_id=? AND stage=?").get(candidate,stage);
  const revision=current.revision+1,id=randomUUID();
  db.prepare("INSERT INTO catalog_decisions(id,candidate_id,stage,revision,status,actor_id,evidence_ref,note,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
   .run(id,candidate,stage,revision,status,actor,evidence,cleanNote,now);
  db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)")
   .run(randomUUID(),"catalog.decision.recorded","catalog_candidate",candidate,JSON.stringify({decision_id:id,stage,revision,status,actor_id:actor,evidence_ref:evidence}),now);
  db.exec("COMMIT");
  return {id,candidateId:candidate,stage,revision,status,actorId:actor,evidenceRef:evidence,note:cleanNote,createdAt:now};
 }catch(error){db.exec("ROLLBACK");throw error;}
}
export function listCatalogDecisions(candidateId,filename){
 const candidate=typeof candidateId==="string"?candidateId.trim():"";
 if(!candidate||candidate.length>160)throw new Error("invalid_catalog_candidate");
 return openLocalDatabase(filename).prepare("SELECT id,candidate_id AS candidateId,stage,revision,status,actor_id AS actorId,evidence_ref AS evidenceRef,note,created_at AS createdAt FROM catalog_decisions WHERE candidate_id=? ORDER BY stage,revision").all(candidate);
}
