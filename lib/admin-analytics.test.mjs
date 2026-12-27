import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase, openLocalDatabase } from "./local-db.mjs";
import { getAdminAnalytics } from "./admin-analytics.mjs";

function withDatabase(run) {
  const directory = mkdtempSync(join(tmpdir(), "nematisport-analytics-"));
  const filename = join(directory, "analytics.sqlite");
  try { return run(filename); }
  finally { closeLocalDatabase(filename); rmSync(directory, { recursive: true, force: true }); }
}

test("admin analytics separates paid revenue from pending orders and purchase requests", () => withDatabase((filename) => {
  const db = openLocalDatabase(filename);
  const now = new Date("2026-12-27T12:00:00.000Z");
  const recent = "2026-12-20T12:00:00.000Z";
  const old = "2026-11-01T12:00:00.000Z";
  const insertOrder = db.prepare("INSERT INTO commerce_orders(id,order_number,idempotency_key,customer_name,phone,subtotal_toman,shipping_toman,total_toman,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)");
  insertOrder.run("order-paid", "NS-PAID", "key-paid", "Private customer", "09120000000", 1200, 0, 1200, "paid", recent);
  insertOrder.run("order-pending", "NS-PENDING", "key-pending", "Private customer", "09120000000", 800, 0, 800, "pending_payment", recent);
  insertOrder.run("order-old", "NS-OLD", "key-old", "Private customer", "09120000000", 9000, 0, 9000, "paid", old);
  db.prepare("INSERT INTO cart_checkout_requests(id,request_number,idempotency_key,customer_name,phone,subtotal_toman,status,created_at) VALUES(?,?,?,?,?,?,?,?)").run("request-1", "NSR-1", "request-key", "Private customer", "09120000000", 600, "pending_confirmation", recent);
  db.prepare("INSERT INTO order_inquiries(id,customer_name,phone,inquiry_type,quantity,details,status,created_at) VALUES(?,?,?,?,?,?,?,?)").run("inquiry-1", "Private customer", "09120000000", "wholesale", 10, "A valid test inquiry", "pending", recent);
  db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)").run("product-1", "test-product", "محصول آزمایشی", "Test product", "sportswear", "active", recent);
  db.prepare("INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)").run("variant-1", "product-1", "SKU-1", 1200, 0, 1);
  db.prepare("INSERT INTO payment_transactions(id,order_id,provider,amount_toman,status,idempotency_key,created_at) VALUES(?,?,?,?,?,?,?)").run("payment-1", "order-paid", "test", 1200, "verified", "payment-key", recent);
  db.prepare("INSERT INTO commerce_order_items(id,order_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at,production_status) VALUES(?,?,?,?,?,?,?,?)").run("line-1", "order-paid", "Test product", 1200, 1, 1200, recent, "quality_check");

  const result = getAdminAnalytics(filename, { now, days: 30 });
  assert.equal(result.orders.total, 2);
  assert.equal(result.orders.paidCount, 1);
  assert.equal(result.orders.paidRevenueToman, 1200);
  assert.equal(result.purchaseRequests.total, 1);
  assert.equal(result.purchaseRequests.requestedValueToman, 600);
  assert.equal(result.inquiries.total, 1);
  assert.equal(result.catalogue.productsActive, 1);
  assert.equal(result.catalogue.activeVariantsOutOfStock, 1);
  assert.deepEqual(result.production.byStatus, [{ status: "quality_check", count: 1 }]);
  assert.deepEqual(result.payments.byStatus, [{ status: "verified", count: 1, amountToman: 1200 }]);
  assert.equal(JSON.stringify(result).includes("Private customer"), false);
  assert.equal(JSON.stringify(result).includes("09120000000"), false);
}));

test("admin analytics returns stable zero values for an empty database", () => withDatabase((filename) => {
  const result = getAdminAnalytics(filename, { now: new Date("2026-12-27T12:00:00.000Z") });
  assert.equal(result.orders.paidRevenueToman, 0);
  assert.equal(result.purchaseRequests.total, 0);
  assert.equal(result.inquiries.total, 0);
  assert.equal(result.catalogue.productsTotal, 0);
  assert.deepEqual(result.payments.byStatus, []);
}));

test("admin analytics rejects unsupported time windows", () => withDatabase((filename) => {
  assert.throws(() => getAdminAnalytics(filename, { days: 0 }), /invalid_analytics_period/);
  assert.throws(() => getAdminAnalytics(filename, { days: 366 }), /invalid_analytics_period/);
}));


test("production status reporting uses the last production update, not the original order-item creation time", () => withDatabase((filename) => {
  const db = openLocalDatabase(filename);
  const now = new Date("2026-12-27T12:00:00.000Z");
  const oldCreatedAt = "2026-10-01T12:00:00.000Z";
  const recentProductionUpdate = "2026-12-25T12:00:00.000Z";
  const oldProductionUpdate = "2026-11-01T12:00:00.000Z";

  const insertOrder = db.prepare("INSERT INTO commerce_orders(id,order_number,idempotency_key,customer_name,phone,subtotal_toman,shipping_toman,total_toman,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)");
  insertOrder.run("old-order-recent-production", "NS-OLD-RECENT", "old-recent-key", "Private customer", "09120000000", 1000, 0, 1000, "paid", oldCreatedAt);
  insertOrder.run("old-order-stale-production", "NS-OLD-STALE", "old-stale-key", "Private customer", "09120000000", 1000, 0, 1000, "paid", oldCreatedAt);

  const insertItem = db.prepare("INSERT INTO commerce_order_items(id,order_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at,production_status,production_updated_at) VALUES(?,?,?,?,?,?,?,?,?)");
  insertItem.run("item-recent-update", "old-order-recent-production", "Old order, recent production", 1000, 1, 1000, oldCreatedAt, "in_production", recentProductionUpdate);
  insertItem.run("item-stale-update", "old-order-stale-production", "Old order, stale production", 1000, 1, 1000, oldCreatedAt, "queued", oldProductionUpdate);

  const result = getAdminAnalytics(filename, { now, days: 30 });
  assert.deepEqual(result.production.byStatus, [{ status: "in_production", count: 1 }]);
}));
