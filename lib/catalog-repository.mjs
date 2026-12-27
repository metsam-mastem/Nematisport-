/**
 * Read-only storefront catalogue projection backed by the PostgreSQL target schema.
 * BIGINT prices are converted only when they fit the existing UI's safe integer contract.
 */
export async function listActiveProductsPostgres(client) {
  if (!client || typeof client.query !== "function") {
    throw new Error("postgres_catalog_client_invalid");
  }

  const result = await client.query(`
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
  `);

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
      if (!Number.isSafeInteger(price) || price < 0) {
        throw new Error("catalog_price_toman_out_of_range");
      }
      if (!Number.isSafeInteger(row.stock_quantity) || row.stock_quantity < 0) {
        throw new Error("catalog_stock_quantity_invalid");
      }
      products.get(row.id).product_variants.push({
        id: row.variant_id,
        sku: row.sku,
        size: row.size,
        color: row.color,
        price_toman: price,
        stock_quantity: row.stock_quantity
      });
    }
  }

  return [...products.values()];
}
