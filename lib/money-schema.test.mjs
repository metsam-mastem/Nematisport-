import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase, openLocalDatabase, createCommerceOrder, createCartCheckoutRequest } from "./local-db.mjs";

function withDatabase(run) {
  const directory = mkdtempSync(join(tmpdir(), "nematisport-money-"));
  const filename = join(directory, "money.sqlite");
  try { return run(filename); }
  finally { closeLocalDatabase(filename); rmSync(directory, { recursive: true, force: true }); }
}

function seedVariant(db, suffix = "money") {
  const now = new Date().toISOString();
  db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)")
    .run("p-" + suffix, suffix, "محصول آزمایشی", "Money test product", "sportswear", "active", now);
  db.prepare("INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)")
    .run("v-" + suffix, "p-" + suffix, "SKU-" + suffix, 125000, 5, 1);
}

test("legacy toman writes dual-write exact IRR minor units for catalogue, order, items and cart", () => withDatabase((filename) => {
  const db = openLocalDatabase(filename);
  seedVariant(db);
  assert.equal(db.prepare("SELECT currency_code,price_minor_units FROM product_variants WHERE id='v-money'").get().price_minor_units, 1250000);
  const order = createCommerceOrder({
    customerName: "Money Customer", phone: "09120000000", idempotencyKey: "money-order-key-01",
    items: [{ variantId: "v-money", quantity: 2 }],
  }, filename);
  const orderRow = db.prepare("SELECT currency_code,subtotal_minor_units,discount_minor_units,tax_minor_units,shipping_minor_units,total_minor_units FROM commerce_orders WHERE id=?").get(order.id);
  assert.deepEqual({ ...orderRow }, {
    currency_code: "IRR", subtotal_minor_units: 2500000, discount_minor_units: 0,
    tax_minor_units: 0, shipping_minor_units: 0, total_minor_units: 2500000,
  });
  const item = db.prepare("SELECT currency_code,unit_price_minor_units,discount_minor_units,tax_minor_units,line_total_minor_units FROM commerce_order_items WHERE order_id=?").get(order.id);
  assert.deepEqual({ ...item }, {
    currency_code: "IRR", unit_price_minor_units: 1250000, discount_minor_units: 0,
    tax_minor_units: 0, line_total_minor_units: 2500000,
  });
  const paymentId = "payment-money-1";
  db.prepare("INSERT INTO payment_transactions(id,order_id,provider,amount_toman,idempotency_key,created_at) VALUES(?,?,?,?,?,?)")
    .run(paymentId, order.id, "test", 250000, "payment-money-key-1", new Date().toISOString());
  assert.deepEqual({ ...db.prepare("SELECT currency_code,amount_minor_units FROM payment_transactions WHERE id=?").get(paymentId) },
    { currency_code: "IRR", amount_minor_units: 2500000 });

  const cart = createCartCheckoutRequest({
    customerName: "Cart Customer", phone: "09120000001", idempotencyKey: "money-cart-key-01",
    items: [{ variantId: "v-money", quantity: 1 }],
  }, filename);
  assert.equal(db.prepare("SELECT subtotal_minor_units,total_minor_units FROM cart_checkout_requests WHERE id=?").get(cart.id).total_minor_units, 1250000);
  assert.equal(db.prepare("SELECT line_total_minor_units FROM cart_checkout_request_items WHERE request_id=?").get(cart.id).line_total_minor_units, 1250000);
}));

test("normalized order totals reject inconsistent monetary updates", () => withDatabase((filename) => {
  const db = openLocalDatabase(filename);
  seedVariant(db, "guard");
  const order = createCommerceOrder({
    customerName: "Guard Customer", phone: "09120000000", idempotencyKey: "money-guard-key-01",
    items: [{ variantId: "v-guard", quantity: 1 }],
  }, filename);
  assert.throws(() => db.prepare("UPDATE commerce_orders SET total_minor_units=999 WHERE id=?").run(order.id),
    /commerce_order_money_reconciliation_failed/);
  assert.throws(() => db.prepare("UPDATE commerce_orders SET discount_minor_units=2000000 WHERE id=?").run(order.id),
    /commerce_order_money_reconciliation_failed/);
}));

test("payment currency must match the order currency", () => withDatabase((filename) => {
  const db = openLocalDatabase(filename);
  seedVariant(db, "currency");
  const order = createCommerceOrder({
    customerName: "Currency Customer", phone: "09120000000", idempotencyKey: "money-currency-key-01",
    items: [{ variantId: "v-currency", quantity: 1 }],
  }, filename);
  assert.throws(() => db.prepare("INSERT INTO payment_transactions(id,order_id,provider,amount_toman,idempotency_key,currency_code,created_at) VALUES(?,?,?,?,?,?,?)")
    .run("payment-currency-1", order.id, "test", 125000, "payment-currency-key-1", "USD", new Date().toISOString()),
  /payment_currency_mismatch/);
}));
