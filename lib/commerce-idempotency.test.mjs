import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase, openLocalDatabase, createCommerceOrder } from "./local-db.mjs";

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
