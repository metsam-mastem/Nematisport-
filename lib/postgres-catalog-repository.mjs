/**
 * Read-only storefront projection over the PostgreSQL target schema.
 * BIGINT prices are accepted only while they fit the existing UI's safe integer contract.
 */
export async function listActiveProducts(queryable) {
  if (!queryable || typeof queryable.query !== "function") {
    throw new Error("postgres_catalog_queryable_invalid");
  }

  const result = await queryable.query(`
    SELECT
      p.id,
      p.slug,
      p.name_fa,
      p.name_en,
      p.description_fa,
      p.category,
      v.id AS variant_id,
      v.sku,
      v.size,
      v.color,
      v.price_toman::text AS price_toman,
      v.stock_quantity
    FROM products AS p
    LEFT JOIN product_variants AS v
      ON v.product_id = p.id
      AND v.is_active = TRUE
    WHERE p.status = 'active'
    ORDER BY p.name_fa, v.sku
  `, []);

  const products = new Map();
  for (const row of result.rows) {
    if (!products.has(row.id)) {
      products.set(row.id, {
        id: row.id,
        slug: row.slug,
        name_fa: row.name_fa,
        name_en: row.name_en,
        description_fa: row.description_fa,
        category: row.category,
        product_variants: []
      });
    }

    if (row.variant_id !== null && row.variant_id !== undefined) {
      const price = Number(row.price_toman);
      const stock = Number(row.stock_quantity);
      if (!Number.isSafeInteger(price) || price < 0 ||
          !Number.isSafeInteger(stock) || stock < 0) {
        throw new Error("postgres_catalog_numeric_out_of_range");
      }
      products.get(row.id).product_variants.push({
        id: row.variant_id,
        sku: row.sku,
        size: row.size,
        color: row.color,
        price_toman: price,
        stock_quantity: stock
      });
    }
  }

  return [...products.values()];
}
