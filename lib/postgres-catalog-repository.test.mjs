import test from "node:test";
import assert from "node:assert/strict";
import { listActiveProducts } from "./postgres-catalog-repository.mjs";

function createQueryable(rows, error = null) {
  const calls = [];
  return {
    calls,
    async query(text, values) {
      calls.push({ text, values });
      if (error) throw error;
      return { rows };
    }
  };
}

test("maps and groups active products with active variants in deterministic order", async () => {
  const queryable = createQueryable([
    {
      id: "product-a",
      slug: "alpha",
      name_fa: "الف",
      name_en: "Alpha",
      description_fa: null,
      category: "sportswear",
      variant_id: "variant-a1",
      sku: "A-001",
      size: "M",
      color: "black",
      price_toman: "125000",
      stock_quantity: 4
    },
    {
      id: "product-a",
      slug: "alpha",
      name_fa: "الف",
      name_en: "Alpha",
      description_fa: null,
      category: "sportswear",
      variant_id: "variant-a2",
      sku: "A-002",
      size: "L",
      color: "blue",
      price_toman: "135000",
      stock_quantity: 0
    },
    {
      id: "product-b",
      slug: "beta",
      name_fa: "بتا",
      name_en: "Beta",
      description_fa: "description",
      category: "print",
      variant_id: null,
      sku: null,
      size: null,
      color: null,
      price_toman: null,
      stock_quantity: null
    }
  ]);

  const products = await listActiveProducts(queryable);
  assert.deepEqual(products, [
    {
      id: "product-a",
      slug: "alpha",
      name_fa: "الف",
      name_en: "Alpha",
      description_fa: null,
      category: "sportswear",
      product_variants: [
        { id: "variant-a1", sku: "A-001", size: "M", color: "black", price_toman: 125000, stock_quantity: 4 },
        { id: "variant-a2", sku: "A-002", size: "L", color: "blue", price_toman: 135000, stock_quantity: 0 }
      ]
    },
    {
      id: "product-b",
      slug: "beta",
      name_fa: "بتا",
      name_en: "Beta",
      description_fa: "description",
      category: "print",
      product_variants: []
    }
  ]);
});

test("uses a parameter-free read query with active variant filtering and stable ordering", async () => {
  const queryable = createQueryable([]);
  await listActiveProducts(queryable);
  assert.equal(queryable.calls.length, 1);
  assert.deepEqual(queryable.calls[0].values, []);
  assert.match(queryable.calls[0].text, /LEFT JOIN product_variants/);
  assert.match(queryable.calls[0].text, /v\.is_active\s*=\s*TRUE/);
  assert.match(queryable.calls[0].text, /p\.status\s*=\s*'active'/);
  assert.match(queryable.calls[0].text, /ORDER BY p\.name_fa, v\.sku/);
});

test("returns an empty list when no active products exist", async () => {
  assert.deepEqual(await listActiveProducts(createQueryable([])), []);
});

test("rejects BIGINT prices outside JavaScript safe integer range", async () => {
  const queryable = createQueryable([{
    id: "p",
    slug: "p",
    name_fa: "P",
    name_en: "P",
    description_fa: null,
    category: "sportswear",
    variant_id: "v",
    sku: "SKU-1",
    size: null,
    color: null,
    price_toman: "9007199254740992",
    stock_quantity: 1
  }]);
  await assert.rejects(listActiveProducts(queryable), /postgres_catalog_numeric_out_of_range/);
});

test("rejects fractional and malformed numeric database values", async () => {
  for (const price of ["1.5", "not-a-number"]) {
    const queryable = createQueryable([{
      id: "p",
      slug: "p",
      name_fa: "P",
      name_en: "P",
      description_fa: null,
      category: "sportswear",
      variant_id: "v",
      sku: "SKU-1",
      size: null,
      color: null,
      price_toman: price,
      stock_quantity: 1
    }]);
    await assert.rejects(listActiveProducts(queryable), /postgres_catalog_numeric_out_of_range/);
  }
});

test("rejects negative inventory and price values", async () => {
  const queryable = createQueryable([{
    id: "p",
    slug: "p",
    name_fa: "P",
    name_en: "P",
    description_fa: null,
    category: "sportswear",
    variant_id: "v",
    sku: "SKU-1",
    size: null,
    color: null,
    price_toman: "-1",
    stock_quantity: -1
  }]);
  await assert.rejects(listActiveProducts(queryable), /postgres_catalog_numeric_out_of_range/);
});

test("propagates database query errors without rewriting them", async () => {
  const failure = new Error("database_unavailable");
  await assert.rejects(listActiveProducts(createQueryable([], failure)), (error) => error === failure);
});

test("rejects a queryable without a query method", async () => {
  await assert.rejects(listActiveProducts({}), /postgres_catalog_queryable_invalid/);
});
