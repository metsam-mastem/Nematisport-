import { openLocalDatabase } from "./local-db.mjs";

function groupedCounts(db, sql, from, to) {
  return db.prepare(sql).all(from, to).map((row) => ({ status: String(row.status), count: Number(row.count) }));
}

/** Read-only snapshot. Pending purchase requests are never counted as paid revenue. */
export function getAdminAnalytics(filename, options = {}) {
  const days = options.days ?? 30;
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error("invalid_analytics_period");
  const now = options.now instanceof Date ? options.now.getTime() : Number(options.now ?? Date.now());
  if (!Number.isFinite(now)) throw new Error("invalid_analytics_timestamp");
  const to = new Date(now).toISOString();
  const from = new Date(now - days * 86400000).toISOString();
  const db = openLocalDatabase(filename);

  const orders = db.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) AS paid_count, COALESCE(SUM(CASE WHEN status='paid' THEN total_toman ELSE 0 END),0) AS paid_revenue_toman FROM commerce_orders WHERE created_at >= ? AND created_at <= ?").get(from, to);
  const requests = db.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(subtotal_toman),0) AS requested_value_toman FROM cart_checkout_requests WHERE created_at >= ? AND created_at <= ?").get(from, to);
  const inquiries = db.prepare("SELECT COUNT(*) AS total FROM order_inquiries WHERE created_at >= ? AND created_at <= ?").get(from, to);
  const catalogue = db.prepare("SELECT (SELECT COUNT(*) FROM products) AS products_total, (SELECT COUNT(*) FROM products WHERE status='active') AS products_active, (SELECT COUNT(*) FROM product_variants) AS variants_total, (SELECT COUNT(*) FROM product_variants WHERE is_active=1) AS variants_active, (SELECT COUNT(*) FROM product_variants WHERE is_active=1 AND stock_quantity=0) AS active_variants_out_of_stock").get();
  const audit = db.prepare("SELECT COUNT(*) AS total, MAX(created_at) AS latest_at FROM audit_events WHERE created_at >= ? AND created_at <= ?").get(from, to);
  const paymentRows = db.prepare("SELECT status,COUNT(*) AS count,COALESCE(SUM(amount_toman),0) AS amount_toman FROM payment_transactions WHERE created_at >= ? AND created_at <= ? GROUP BY status ORDER BY status").all(from, to);

  return {
    period: { days, from, to, generatedAt: to },
    orders: {
      total: Number(orders.total), paidCount: Number(orders.paid_count ?? 0), paidRevenueToman: Number(orders.paid_revenue_toman),
      byStatus: groupedCounts(db, "SELECT status,COUNT(*) AS count FROM commerce_orders WHERE created_at >= ? AND created_at <= ? GROUP BY status ORDER BY status", from, to),
    },
    purchaseRequests: {
      total: Number(requests.total), requestedValueToman: Number(requests.requested_value_toman),
      byStatus: groupedCounts(db, "SELECT status,COUNT(*) AS count FROM cart_checkout_requests WHERE created_at >= ? AND created_at <= ? GROUP BY status ORDER BY status", from, to),
    },
    inquiries: {
      total: Number(inquiries.total),
      byStatus: groupedCounts(db, "SELECT status,COUNT(*) AS count FROM order_inquiries WHERE created_at >= ? AND created_at <= ? GROUP BY status ORDER BY status", from, to),
    },
    catalogue: {
      productsTotal: Number(catalogue.products_total), productsActive: Number(catalogue.products_active),
      variantsTotal: Number(catalogue.variants_total), variantsActive: Number(catalogue.variants_active),
      activeVariantsOutOfStock: Number(catalogue.active_variants_out_of_stock),
    },
    production: {
      byStatus: groupedCounts(db, "SELECT production_status AS status,COUNT(*) AS count FROM commerce_order_items WHERE COALESCE(production_updated_at,created_at) >= ? AND COALESCE(production_updated_at,created_at) <= ? GROUP BY production_status ORDER BY production_status", from, to),
    },
    payments: {
      byStatus: paymentRows.map((row) => ({ status: String(row.status), count: Number(row.count), amountToman: Number(row.amount_toman) })),
    },
    audit: { events: Number(audit.total), latestAt: audit.latest_at ?? null },
  };
}
