import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { closeLocalDatabase, openLocalDatabase, createCommerceOrder, createCartCheckoutRequest } from "./local-db.mjs";

function withDatabase(run) {
  const directory = mkdtempSync(join(tmpdir(), "nematisport-commerce-"));
  const filename = join(directory, "test.sqlite");
  try { return run(filename); }
  finally { closeLocalDatabase(filename); rmSync(directory, { recursive: true, force: true }); }
}

test("reuses an idempotent order without reserving inventory twice", () => withDatabase((filename) => {
  const db = openLocalDatabase(filename);
  db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)")
    .run("p-idem", "idempotent-product", "محصول آزمون", "Idempotent product", "sportswear", "active", new Date().toISOString());
  db.prepare("INSERT INTO product_variants(id,product_id,sku,size,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?,?)")
    .run("v-idem", "p-idem", "SKU-IDEM", "M", 200_000, 5, 1);

  const input = {
    customerName: "Test Customer",
    phone: "09120000000",
    idempotencyKey: "stable-idempotency-key",
    items: [{ variantId: "v-idem", quantity: 2 }],
  };
  const first = createCommerceOrder(input, filename);
  const retry = createCommerceOrder(input, filename);

  assert.equal(first.reused, false);
  assert.equal(retry.reused, true);
  assert.equal(retry.id, first.id);
  assert.equal(retry.total_toman, first.total_toman);
  assert.equal(db.prepare("SELECT stock_quantity FROM product_variants WHERE id='v-idem'").get().stock_quantity, 3);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM commerce_orders").get().count, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM commerce_order_items").get().count, 1);
}));

test("rejects reuse of an idempotency key with a different order payload", () => withDatabase((filename) => {
  const db = openLocalDatabase(filename);
  db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)")
    .run("p-mismatch", "mismatch-product", "محصول آزمون", "Mismatch product", "sportswear", "active", new Date().toISOString());
  db.prepare("INSERT INTO product_variants(id,product_id,sku,size,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?,?)")
    .run("v-mismatch", "p-mismatch", "SKU-MISMATCH", "M", 200_000, 5, 1);

  const first = createCommerceOrder({
    customerName: "Test Customer",
    phone: "09120000000",
    idempotencyKey: "reused-key",
    items: [{ variantId: "v-mismatch", quantity: 1 }],
  }, filename);

  assert.throws(() => createCommerceOrder({
    customerName: "Test Customer",
    phone: "09120000000",
    idempotencyKey: "reused-key",
    items: [{ variantId: "v-mismatch", quantity: 3 }],
  }, filename), /idempotency_key_payload_mismatch/);

  assert.equal(db.prepare("SELECT stock_quantity FROM product_variants WHERE id='v-mismatch'").get().stock_quantity, 4);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM commerce_orders").get().count, 1);
  assert.equal(first.reused, false);
}));

test("rejects reuse of a cart request key with a different payload", () => withDatabase((filename) => {
  const db = openLocalDatabase(filename);
  db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)")
    .run("p-cart-mismatch", "cart-mismatch-product", "محصول آزمون", "Cart mismatch product", "sportswear", "active", new Date().toISOString());
  db.prepare("INSERT INTO product_variants(id,product_id,sku,size,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?,?)")
    .run("v-cart-mismatch", "p-cart-mismatch", "SKU-CART-MISMATCH", "M", 200_000, 5, 1);

  const first = createCartCheckoutRequest({
    customerName: "Test Customer",
    phone: "09120000000",
    idempotencyKey: "cart-reused-key",
    items: [{ variantId: "v-cart-mismatch", quantity: 1 }],
  }, filename);

  assert.throws(() => createCartCheckoutRequest({
    customerName: "Test Customer",
    phone: "09120000000",
    idempotencyKey: "cart-reused-key",
    items: [{ variantId: "v-cart-mismatch", quantity: 2 }],
  }, filename), /idempotency_key_payload_mismatch/);

  assert.equal(first.reused, false);
  assert.equal(db.prepare("SELECT stock_quantity FROM product_variants WHERE id='v-cart-mismatch'").get().stock_quantity, 5);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM cart_checkout_requests").get().count, 1);
}));

test("adds idempotency fingerprint columns to an existing SQLite schema", () => withDatabase((filename) => {
  const legacy = new DatabaseSync(filename);
  legacy.exec(`
    CREATE TABLE commerce_orders (
      id TEXT PRIMARY KEY, order_number TEXT NOT NULL UNIQUE, idempotency_key TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, address TEXT, notes TEXT,
      subtotal_toman INTEGER NOT NULL, shipping_toman INTEGER NOT NULL DEFAULT 0,
      total_toman INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE cart_checkout_requests (
      id TEXT PRIMARY KEY, request_number TEXT NOT NULL UNIQUE, idempotency_key TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, address TEXT, notes TEXT,
      subtotal_toman INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL
    );
  `);
  legacy.close();

  const migrated = openLocalDatabase(filename);
  const orderColumns = migrated.prepare("PRAGMA table_info(commerce_orders)").all().map((column) => column.name);
  const requestColumns = migrated.prepare("PRAGMA table_info(cart_checkout_requests)").all().map((column) => column.name);
  assert.ok(orderColumns.includes("request_fingerprint"));
  assert.ok(requestColumns.includes("request_fingerprint"));
}));
