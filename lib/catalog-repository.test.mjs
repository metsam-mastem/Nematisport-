import test from "node:test";
import assert from "node:assert/strict";
import { listActiveProductsPostgres } from "./catalog-repository.mjs";

test("catalogue PostgreSQL reader requires a query-capable client", async () => {
  await assert.rejects(() => listActiveProductsPostgres(null), /postgres_catalog_client_invalid/);
});

test("catalogue PostgreSQL reader groups active variants into the existing storefront contract", async () => {
  let statement;
  const client = {
    async query(sql) {
      statement = sql;
      return { rows: [
        { id: "p1", slug: "alpha", name_fa: "الف", name_en: "Alpha", description_fa: null, category: "sportswear", variant_id: "v1", sku: "SKU-1", size: "M", color: "Black", price_toman: "125000", stock_quantity: 3 },
        { id: "p1", slug: "alpha", name_fa: "الف", name_en: "Alpha", description_fa: null, category: "sportswear", variant_id: "v2", sku: "SKU-2", size: "L", color: "Blue", price_toman: "150000", stock_quantity: 0 },
        { id: "p2", slug: "beta", name_fa: "بتا", name_en: "Beta", description_fa: "توضیح", category: "printing", variant_id: null, sku: null, size: null, color: null, price_toman: null, stock_quantity: null }
      ] };
    }
  };
  const result = await listActiveProductsPostgres(client);
  assert.match(statement, /p\.status\s*=\s*'active'/);
  assert.match(statement, /v\.is_active\s*=\s*TRUE/);
  assert.match(statement, /ORDER BY p\.name_fa, v\.sku/);
  assert.deepEqual(result, [
    { id: "p1", slug: "alpha", name_fa: "الف", name_en: "Alpha", description_fa: null, category: "sportswear", product_variants: [
      { id: "v1", sku: "SKU-1", size: "M", color: "Black", price_toman: 125000, stock_quantity: 3 },
      { id: "v2", sku: "SKU-2", size: "L", color: "Blue", price_toman: 150000, stock_quantity: 0 }
    ] },
    { id: "p2", slug: "beta", name_fa: "بتا", name_en: "Beta", description_fa: "توضیح", category: "printing", product_variants: [] }
  ]);
});

test("catalogue PostgreSQL reader rejects BIGINT values outside the storefront safe integer range", async () => {
  const client = { async query() { return { rows: [
    { id: "p1", slug: "alpha", name_fa: "الف", name_en: "Alpha", description_fa: null, category: "sportswear", variant_id: "v1", sku: "SKU-1", size: null, color: null, price_toman: "9007199254740992", stock_quantity: 1 }
  ] }; } };
  await assert.rejects(() => listActiveProductsPostgres(client), /catalog_price_toman_out_of_range/);
});

test("catalogue PostgreSQL reader preserves empty result semantics", async () => {
  const client = { async query() { return { rows: [] }; } };
  assert.deepEqual(await listActiveProductsPostgres(client), []);
});
