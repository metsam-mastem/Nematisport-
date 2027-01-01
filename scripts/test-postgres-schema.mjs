import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getPostgresPool, closePostgresPool } from "../lib/postgres-runtime.mjs";
import { withPostgresTransaction } from "../lib/postgres-transaction.mjs";
import { listActiveProducts } from "../lib/postgres-catalog-repository.mjs";

const runtime = {};
const pool = getPostgresPool({ runtime, onIdleError: () => {} });
const mode = process.argv[2] ?? "present";
const tableNames = [
  "order_inquiries",
  "products",
  "product_variants",
  "commerce_orders",
  "commerce_order_items",
  "payment_transactions",
  "rate_limits",
  "audit_events",
  "cart_checkout_requests",
  "cart_checkout_request_items",
  "ai_knowledge_sources",
  "ai_knowledge_chunks",
  "ai_conversations",
  "ai_messages",
  "ai_tickets",
  "ai_ticket_events",
  "ai_agent_feedback"
];

async function expectConstraint(client, sql, values, code) {
  await client.query("SAVEPOINT schema_constraint_probe");
  await assert.rejects(client.query(sql, values), (error) => error.code === code);
  await client.query("ROLLBACK TO SAVEPOINT schema_constraint_probe");
  await client.query("RELEASE SAVEPOINT schema_constraint_probe");
}

try {
  if (mode === "absent") {
    const result = await pool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name = ANY($1::text[])",
      [tableNames]
    );
    assert.deepEqual(result.rows.map((row) => row.table_name).sort(), []);
    process.stdout.write(JSON.stringify({ status: "PASS", schema: "absent_after_down" }) + "\n");
  } else {
    const tables = await pool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name = ANY($1::text[]) ORDER BY table_name",
      [tableNames]
    );
    assert.deepEqual(tables.rows.map((row) => row.table_name), [...tableNames].sort());

    const columns = await pool.query(
      "SELECT table_name,column_name,data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' AND ((table_name='commerce_order_items' AND column_name='line_position') OR (table_name='cart_checkout_request_items' AND column_name='line_position') OR (table_name='audit_events' AND column_name='payload_json') OR (table_name='product_variants' AND column_name IN ('price_toman','price_minor_units','currency_code','is_active')) OR (table_name='commerce_orders' AND column_name IN ('currency_code','subtotal_minor_units','discount_minor_units','tax_minor_units','shipping_minor_units','total_minor_units')) OR (table_name='commerce_order_items' AND column_name IN ('currency_code','unit_price_minor_units','discount_minor_units','tax_minor_units','line_total_minor_units')) OR (table_name='payment_transactions' AND column_name IN ('currency_code','amount_minor_units')) OR (table_name='cart_checkout_requests' AND column_name IN ('currency_code','subtotal_minor_units','discount_minor_units','tax_minor_units','shipping_minor_units','total_minor_units')) OR (table_name='cart_checkout_request_items' AND column_name IN ('currency_code','unit_price_minor_units','discount_minor_units','tax_minor_units','line_total_minor_units')) OR (table_name='rate_limits' AND column_name='reset_at'))"
    );
    const columnMap = new Map(columns.rows.map((row) => [row.table_name + "." + row.column_name, row]));
    assert.equal(columnMap.get("commerce_order_items.line_position")?.data_type, "integer");
    assert.equal(columnMap.get("commerce_order_items.line_position")?.is_nullable, "NO");
    assert.equal(columnMap.get("cart_checkout_request_items.line_position")?.data_type, "integer");
    assert.equal(columnMap.get("cart_checkout_request_items.line_position")?.is_nullable, "NO");
    assert.equal(columnMap.get("audit_events.payload_json")?.data_type, "jsonb");
    assert.equal(columnMap.get("product_variants.price_toman")?.data_type, "bigint");
    assert.equal(columnMap.get("product_variants.price_minor_units")?.data_type, "bigint");
    assert.equal(columnMap.get("product_variants.currency_code")?.data_type, "text");
    for (const [table, names] of Object.entries({
      commerce_orders: ["subtotal_minor_units","discount_minor_units","tax_minor_units","shipping_minor_units","total_minor_units"],
      commerce_order_items: ["unit_price_minor_units","discount_minor_units","tax_minor_units","line_total_minor_units"],
      payment_transactions: ["amount_minor_units"],
      cart_checkout_requests: ["subtotal_minor_units","discount_minor_units","tax_minor_units","shipping_minor_units","total_minor_units"],
      cart_checkout_request_items: ["unit_price_minor_units","discount_minor_units","tax_minor_units","line_total_minor_units"],
    })) {
      for (const name of names) assert.equal(columnMap.get(table + "." + name)?.data_type, "bigint", table + "." + name);
      assert.equal(columnMap.get(table + ".currency_code")?.data_type, "text", table + ".currency_code");
    }
    assert.equal(columnMap.get("product_variants.is_active")?.data_type, "boolean");
    assert.equal(columnMap.get("rate_limits.reset_at")?.data_type, "bigint");

    const productId = randomUUID();
    const variantId = randomUUID();
    const orderId = randomUUID();
    const requestId = randomUUID();
    const now = new Date().toISOString();
    await withPostgresTransaction(pool, async (client) => {
      await client.query(
        "INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)",
        [productId, "schema-" + productId, "محصول آزمایشی", "Schema Probe", "sportswear", "draft", now]
      );
      await client.query(
        "INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES($1,$2,$3,$4,$5,$6)",
        [variantId, productId, "SKU-" + variantId, 100000, 5, true]
      );
      const inactiveVariantId = randomUUID();
      await client.query(
        "INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES($1,$2,$3,$4,$5,$6)",
        [inactiveVariantId, productId, "INACTIVE-" + inactiveVariantId, 200000, 9, false]
      );
      await client.query("UPDATE products SET status='active' WHERE id=$1", [productId]);
      const catalogProducts = await listActiveProducts(client);
      assert.equal(catalogProducts.length, 1);
      assert.equal(catalogProducts[0].id, productId);
      assert.deepEqual(catalogProducts[0].product_variants, [{
        id: variantId,
        sku: "SKU-" + variantId,
        size: null,
        color: null,
        price_toman: 100000,
        stock_quantity: 5
      }]);
      await client.query("UPDATE products SET status='draft' WHERE id=$1", [productId]);
      await expectConstraint(
        client,
        "INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES($1,$2,$3,$4,$5,$6)",
        [randomUUID(), randomUUID(), "FK-" + randomUUID(), 1000, 1, true],
        "23503"
      );
      await expectConstraint(
        client,
        "INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES($1,$2,$3,$4,$5,$6)",
        [randomUUID(), productId, "SKU-" + variantId, 1000, 1, true],
        "23505"
      );
      await client.query(
        "INSERT INTO commerce_orders(id,order_number,idempotency_key,customer_name,phone,subtotal_toman,shipping_toman,total_toman,status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
        [orderId, "NS-SCHEMA-" + orderId, "schema-" + orderId, "Schema Probe", "+10000000000", 100000, 0, 100000, "pending_payment", now]
      );
      await expectConstraint(
        client,
        "INSERT INTO commerce_orders(id,order_number,idempotency_key,customer_name,phone,subtotal_toman,shipping_toman,total_toman,status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
        [randomUUID(), "NS-RETRY-" + randomUUID(), "schema-" + orderId, "Schema Probe", "+10000000000", 100000, 0, 100000, "pending_payment", now],
        "23505"
      );
      await client.query(
        "INSERT INTO commerce_order_items(id,order_id,variant_id,product_name_snapshot,sku_snapshot,scope_id_snapshot,production_status,unit_price_toman,quantity,line_total_toman,created_at,line_position) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)",
        [randomUUID(), orderId, variantId, "Schema Probe", "SKU-" + variantId, "sportswear", "pending", 100000, 1, 100000, now, 0]
      );
      await client.query(
        "INSERT INTO payment_transactions(id,order_id,provider,amount_toman,idempotency_key,created_at) VALUES($1,$2,$3,$4,$5,$6)",
        [randomUUID(), orderId, "ci-probe", 100000, "payment-" + orderId, now]
      );
      await expectConstraint(
        client,
        "INSERT INTO payment_transactions(id,order_id,provider,amount_toman,idempotency_key,created_at) VALUES($1,$2,$3,$4,$5,$6)",
        [randomUUID(), orderId, "ci-probe", 100000, "payment-" + orderId, now],
        "23505"
      );
      await client.query(
        "INSERT INTO cart_checkout_requests(id,request_number,idempotency_key,customer_name,phone,subtotal_toman,status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
        [requestId, "NSR-" + requestId, "request-" + requestId, "Schema Probe", "+10000000000", 100000, "pending_confirmation", now]
      );
      await client.query(
        "INSERT INTO cart_checkout_request_items(id,request_id,variant_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at,line_position) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [randomUUID(), requestId, variantId, "Checkout Probe", 100000, 1, 100000, now, 0]
      );
      await expectConstraint(
        client,
        "INSERT INTO cart_checkout_request_items(id,request_id,variant_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at,line_position) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [randomUUID(), requestId, variantId, "Duplicate Request Position", 100000, 1, 100000, now, 0],
        "23505"
      );
      await expectConstraint(
        client,
        "INSERT INTO commerce_orders(id,order_number,idempotency_key,customer_name,phone,subtotal_toman,shipping_toman,total_toman,status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
        [randomUUID(), "NS-BAD-" + randomUUID(), "bad-" + randomUUID(), "Schema Probe", "+10000000000", 100, 0, 99, "pending_payment", now],
        "23514"
      );
      await expectConstraint(
        client,
        "INSERT INTO commerce_order_items(id,order_id,variant_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at,line_position) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [randomUUID(), orderId, variantId, "Bad Quantity", 100000, 0, 0, now, 1],
        "23514"
      );
      await expectConstraint(
        client,
        "INSERT INTO commerce_order_items(id,order_id,variant_id,product_name_snapshot,unit_price_toman,quantity,line_total_toman,created_at,line_position) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
        [randomUUID(), orderId, variantId, "Duplicate Position", 100000, 1, 100000, now, 0],
        "23505"
      );
      await expectConstraint(
        client,
        "INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES($1,$2,$3,$4,$5,$6)",
        [randomUUID(), "schema.probe", "product", productId, "not-json", now],
        "22P02"
      );
      await expectConstraint(client, "DELETE FROM products WHERE id=$1", [productId], "23503");
      await expectConstraint(client, "DELETE FROM commerce_orders WHERE id=$1", [orderId], "23503");
      await expectConstraint(client, "DELETE FROM cart_checkout_requests WHERE id=$1", [requestId], "23503");

      await client.query("DELETE FROM product_variants WHERE id=$1", [variantId]);
      await client.query("DELETE FROM product_variants WHERE id=$1", [inactiveVariantId]);
      const nulledReferences = await client.query(
        "SELECT (SELECT variant_id FROM commerce_order_items WHERE order_id=$1 LIMIT 1) AS order_variant_id, (SELECT variant_id FROM cart_checkout_request_items WHERE request_id=$2 LIMIT 1) AS request_variant_id",
        [orderId, requestId]
      );
      assert.equal(nulledReferences.rows[0].order_variant_id, null);
      assert.equal(nulledReferences.rows[0].request_variant_id, null);
      await client.query("DELETE FROM commerce_order_items WHERE order_id=$1", [orderId]);
      await client.query("DELETE FROM payment_transactions WHERE order_id=$1", [orderId]);
      await client.query("DELETE FROM commerce_orders WHERE id=$1", [orderId]);
      await client.query("DELETE FROM cart_checkout_request_items WHERE request_id=$1", [requestId]);
      await client.query("DELETE FROM cart_checkout_requests WHERE id=$1", [requestId]);
      await client.query("DELETE FROM products WHERE id=$1", [productId]);
    });

    const indexNames = await pool.query(
      "SELECT indexname FROM pg_indexes WHERE schemaname='public' AND indexname = ANY($1::text[])",
      [[
        "product_variants_product_idx",
        "products_status_category_idx",
        "order_inquiries_owner_scope_idx",
        "commerce_orders_owner_idx",
        "cart_requests_owner_idx",
        "cart_request_items_scope_idx",
        "commerce_order_items_scope_idx",
        "ai_knowledge_sources_status_idx",
        "ai_knowledge_chunks_source_idx",
        "ai_conversations_owner_idx",
        "ai_messages_conversation_idx",
        "ai_tickets_queue_idx",
        "ai_tickets_owner_idx",
        "ai_ticket_events_ticket_idx",
        "order_inquiries_ai_conversation_idx",
        "product_variants_currency_price_idx",
        "commerce_orders_currency_created_idx",
        "payment_transactions_currency_status_idx"
      ]]
    );
    assert.equal(indexNames.rows.length, 18);
    const rateLimitPrimaryKey = await pool.query(
      "SELECT contype FROM pg_constraint WHERE conrelid='rate_limits'::regclass AND conname='rate_limits_pkey'"
    );
    assert.equal(rateLimitPrimaryKey.rows[0]?.contype, "p");

    const migrationCount = await pool.query("SELECT COUNT(*)::INTEGER AS count FROM pgmigrations");
    assert.equal(migrationCount.rows[0].count, 3);
    process.stdout.write(JSON.stringify({
      status: "PASS",
      schemaTables: tableNames.length,
      cataloguePostgresProjection: "PASS",
      linePosition: "PASS",
      typeMapping: "PASS",
      foreignKeyConstraint: "PASS",
      uniqueSkuConstraint: "PASS",
      orderTotalConstraint: "PASS",
      itemQuantityConstraint: "PASS",
      itemPositionConstraint: "PASS",
      requestLinePositionConstraint: "PASS",
      orderAndPaymentIdempotency: "PASS",
      foreignKeyDeleteActions: "PASS",
      indexInventory: "PASS",
      jsonbValidation: "PASS",
      migrationHistory: "PASS"
    }) + "\n");
  }
} finally {
  await closePostgresPool(runtime);
}
