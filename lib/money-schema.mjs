const TABLE_COLUMNS = {
  product_variants: {
    currency_code: "TEXT NOT NULL DEFAULT 'IRR' CHECK(length(currency_code)=3 AND currency_code=upper(currency_code))",
    price_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(price_minor_units)='integer' AND price_minor_units>=0)",
  },
  commerce_orders: {
    currency_code: "TEXT NOT NULL DEFAULT 'IRR' CHECK(length(currency_code)=3 AND currency_code=upper(currency_code))",
    subtotal_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(subtotal_minor_units)='integer' AND subtotal_minor_units>=0)",
    discount_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(discount_minor_units)='integer' AND discount_minor_units>=0)",
    tax_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(tax_minor_units)='integer' AND tax_minor_units>=0)",
    shipping_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(shipping_minor_units)='integer' AND shipping_minor_units>=0)",
    total_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(total_minor_units)='integer' AND total_minor_units>=0)",
  },
  commerce_order_items: {
    currency_code: "TEXT NOT NULL DEFAULT 'IRR' CHECK(length(currency_code)=3 AND currency_code=upper(currency_code))",
    unit_price_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(unit_price_minor_units)='integer' AND unit_price_minor_units>=0)",
    discount_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(discount_minor_units)='integer' AND discount_minor_units>=0)",
    tax_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(tax_minor_units)='integer' AND tax_minor_units>=0)",
    line_total_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(line_total_minor_units)='integer' AND line_total_minor_units>=0)",
  },
  payment_transactions: {
    currency_code: "TEXT NOT NULL DEFAULT 'IRR' CHECK(length(currency_code)=3 AND currency_code=upper(currency_code))",
    amount_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(amount_minor_units)='integer' AND amount_minor_units>=0)",
  },
  cart_checkout_requests: {
    currency_code: "TEXT NOT NULL DEFAULT 'IRR' CHECK(length(currency_code)=3 AND currency_code=upper(currency_code))",
    subtotal_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(subtotal_minor_units)='integer' AND subtotal_minor_units>=0)",
    discount_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(discount_minor_units)='integer' AND discount_minor_units>=0)",
    tax_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(tax_minor_units)='integer' AND tax_minor_units>=0)",
    shipping_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(shipping_minor_units)='integer' AND shipping_minor_units>=0)",
    total_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(total_minor_units)='integer' AND total_minor_units>=0)",
  },
  cart_checkout_request_items: {
    currency_code: "TEXT NOT NULL DEFAULT 'IRR' CHECK(length(currency_code)=3 AND currency_code=upper(currency_code))",
    unit_price_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(unit_price_minor_units)='integer' AND unit_price_minor_units>=0)",
    discount_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(discount_minor_units)='integer' AND discount_minor_units>=0)",
    tax_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(tax_minor_units)='integer' AND tax_minor_units>=0)",
    line_total_minor_units: "INTEGER NOT NULL DEFAULT 0 CHECK(typeof(line_total_minor_units)='integer' AND line_total_minor_units>=0)",
  },
};

const BACKFILL = {
  product_variants: "UPDATE product_variants SET price_minor_units=price_toman*10 WHERE price_minor_units=0 AND price_toman>0",
  commerce_orders: `UPDATE commerce_orders SET
    subtotal_minor_units=CASE WHEN subtotal_minor_units=0 THEN subtotal_toman*10 ELSE subtotal_minor_units END,
    shipping_minor_units=CASE WHEN shipping_minor_units=0 THEN shipping_toman*10 ELSE shipping_minor_units END,
    total_minor_units=CASE WHEN total_minor_units=0 THEN total_toman*10 ELSE total_minor_units END`,
  commerce_order_items: `UPDATE commerce_order_items SET
    unit_price_minor_units=CASE WHEN unit_price_minor_units=0 THEN unit_price_toman*10 ELSE unit_price_minor_units END,
    line_total_minor_units=CASE WHEN line_total_minor_units=0 THEN line_total_toman*10 ELSE line_total_minor_units END`,
  payment_transactions: "UPDATE payment_transactions SET amount_minor_units=amount_toman*10 WHERE amount_minor_units=0 AND amount_toman>0",
  cart_checkout_requests: `UPDATE cart_checkout_requests SET
    subtotal_minor_units=CASE WHEN subtotal_minor_units=0 THEN subtotal_toman*10 ELSE subtotal_minor_units END,
    total_minor_units=CASE WHEN total_minor_units=0 THEN subtotal_toman*10 ELSE total_minor_units END`,
  cart_checkout_request_items: `UPDATE cart_checkout_request_items SET
    unit_price_minor_units=CASE WHEN unit_price_minor_units=0 THEN unit_price_toman*10 ELSE unit_price_minor_units END,
    line_total_minor_units=CASE WHEN line_total_minor_units=0 THEN line_total_toman*10 ELSE line_total_minor_units END`,
};

export function ensureMoneySchema(db) {
  const changed = new Set();
  for (const [table, columns] of Object.entries(TABLE_COLUMNS)) {
    const existing = new Set(db.prepare(`PRAGMA table_info("${table}")`).all().map((column) => column.name));
    for (const [name, definition] of Object.entries(columns)) {
      if (!existing.has(name)) {
        db.exec(`ALTER TABLE "${table}" ADD COLUMN "${name}" ${definition}`);
        changed.add(table);
      }
    }
  }

  for (const table of changed) {
    db.exec(BACKFILL[table]);
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS product_variants_currency_price_idx ON product_variants(currency_code,price_minor_units);
    CREATE INDEX IF NOT EXISTS commerce_orders_currency_created_idx ON commerce_orders(currency_code,created_at);
    CREATE INDEX IF NOT EXISTS payment_transactions_currency_status_idx ON payment_transactions(currency_code,status);

    CREATE TRIGGER IF NOT EXISTS commerce_orders_money_insert
    BEFORE INSERT ON commerce_orders
    WHEN NEW.total_minor_units <> NEW.subtotal_minor_units - NEW.discount_minor_units + NEW.tax_minor_units + NEW.shipping_minor_units
      OR NEW.discount_minor_units > NEW.subtotal_minor_units
    BEGIN SELECT RAISE(ABORT,'commerce_order_money_reconciliation_failed'); END;
    CREATE TRIGGER IF NOT EXISTS commerce_orders_money_update
    BEFORE UPDATE OF subtotal_minor_units,discount_minor_units,tax_minor_units,shipping_minor_units,total_minor_units
    ON commerce_orders
    WHEN NEW.total_minor_units <> NEW.subtotal_minor_units - NEW.discount_minor_units + NEW.tax_minor_units + NEW.shipping_minor_units
      OR NEW.discount_minor_units > NEW.subtotal_minor_units
    BEGIN SELECT RAISE(ABORT,'commerce_order_money_reconciliation_failed'); END;

    CREATE TRIGGER IF NOT EXISTS product_variants_money_insert
    AFTER INSERT ON product_variants
    WHEN NEW.price_minor_units=0 AND NEW.price_toman>0
    BEGIN UPDATE product_variants SET price_minor_units=NEW.price_toman*10 WHERE id=NEW.id; END;
    CREATE TRIGGER IF NOT EXISTS product_variants_money_update
    AFTER UPDATE OF price_toman ON product_variants
    WHEN NEW.price_minor_units=OLD.price_minor_units AND NEW.price_toman<>OLD.price_toman
    BEGIN UPDATE product_variants SET price_minor_units=NEW.price_toman*10 WHERE id=NEW.id; END;

    CREATE TRIGGER IF NOT EXISTS commerce_orders_money_legacy_insert
    AFTER INSERT ON commerce_orders
    WHEN NEW.subtotal_minor_units=0 AND NEW.discount_minor_units=0 AND NEW.tax_minor_units=0
      AND NEW.shipping_minor_units=0 AND NEW.total_minor_units=0
      AND (NEW.subtotal_toman>0 OR NEW.shipping_toman>0)
    BEGIN UPDATE commerce_orders SET subtotal_minor_units=NEW.subtotal_toman*10,
      shipping_minor_units=NEW.shipping_toman*10,total_minor_units=NEW.total_toman*10 WHERE id=NEW.id; END;
    CREATE TRIGGER IF NOT EXISTS commerce_orders_money_legacy_update
    AFTER UPDATE OF subtotal_toman,shipping_toman,total_toman ON commerce_orders
    WHEN NEW.subtotal_minor_units=OLD.subtotal_minor_units AND NEW.total_minor_units=OLD.total_minor_units
      AND (NEW.subtotal_toman<>OLD.subtotal_toman OR NEW.shipping_toman<>OLD.shipping_toman OR NEW.total_toman<>OLD.total_toman)
    BEGIN UPDATE commerce_orders SET subtotal_minor_units=NEW.subtotal_toman*10,
      shipping_minor_units=NEW.shipping_toman*10,total_minor_units=NEW.total_toman*10 WHERE id=NEW.id; END;

    CREATE TRIGGER IF NOT EXISTS commerce_order_items_money_legacy_insert
    AFTER INSERT ON commerce_order_items
    WHEN NEW.unit_price_minor_units=0 AND NEW.discount_minor_units=0 AND NEW.tax_minor_units=0
      AND NEW.line_total_minor_units=0 AND NEW.unit_price_toman>0
    BEGIN UPDATE commerce_order_items SET unit_price_minor_units=NEW.unit_price_toman*10,
      line_total_minor_units=NEW.line_total_toman*10 WHERE id=NEW.id; END;
    CREATE TRIGGER IF NOT EXISTS commerce_order_items_money_legacy_update
    AFTER UPDATE OF unit_price_toman,line_total_toman ON commerce_order_items
    WHEN NEW.unit_price_minor_units=OLD.unit_price_minor_units AND NEW.line_total_minor_units=OLD.line_total_minor_units
      AND (NEW.unit_price_toman<>OLD.unit_price_toman OR NEW.line_total_toman<>OLD.line_total_toman)
    BEGIN UPDATE commerce_order_items SET unit_price_minor_units=NEW.unit_price_toman*10,
      line_total_minor_units=NEW.line_total_toman*10 WHERE id=NEW.id; END;

    CREATE TRIGGER IF NOT EXISTS payment_transactions_money_legacy_insert
    AFTER INSERT ON payment_transactions
    WHEN NEW.amount_minor_units=0 AND NEW.amount_toman>0
    BEGIN UPDATE payment_transactions SET amount_minor_units=NEW.amount_toman*10 WHERE id=NEW.id; END;
    CREATE TRIGGER IF NOT EXISTS payment_transactions_money_legacy_update
    AFTER UPDATE OF amount_toman ON payment_transactions
    WHEN NEW.amount_minor_units=OLD.amount_minor_units AND NEW.amount_toman<>OLD.amount_toman
    BEGIN UPDATE payment_transactions SET amount_minor_units=NEW.amount_toman*10 WHERE id=NEW.id; END;

    CREATE TRIGGER IF NOT EXISTS cart_checkout_requests_money_legacy_insert
    AFTER INSERT ON cart_checkout_requests
    WHEN NEW.subtotal_minor_units=0 AND NEW.discount_minor_units=0 AND NEW.tax_minor_units=0
      AND NEW.shipping_minor_units=0 AND NEW.total_minor_units=0 AND NEW.subtotal_toman>0
    BEGIN UPDATE cart_checkout_requests SET subtotal_minor_units=NEW.subtotal_toman*10,
      total_minor_units=NEW.subtotal_toman*10 WHERE id=NEW.id; END;
    CREATE TRIGGER IF NOT EXISTS cart_checkout_requests_money_legacy_update
    AFTER UPDATE OF subtotal_toman ON cart_checkout_requests
    WHEN NEW.subtotal_minor_units=OLD.subtotal_minor_units AND NEW.total_minor_units=OLD.total_minor_units
      AND NEW.subtotal_toman<>OLD.subtotal_toman
    BEGIN UPDATE cart_checkout_requests SET subtotal_minor_units=NEW.subtotal_toman*10,
      total_minor_units=NEW.subtotal_toman*10 WHERE id=NEW.id; END;

    CREATE TRIGGER IF NOT EXISTS cart_checkout_items_money_legacy_insert
    AFTER INSERT ON cart_checkout_request_items
    WHEN NEW.unit_price_minor_units=0 AND NEW.discount_minor_units=0 AND NEW.tax_minor_units=0
      AND NEW.line_total_minor_units=0 AND NEW.unit_price_toman>0
    BEGIN UPDATE cart_checkout_request_items SET unit_price_minor_units=NEW.unit_price_toman*10,
      line_total_minor_units=NEW.line_total_toman*10 WHERE id=NEW.id; END;
    CREATE TRIGGER IF NOT EXISTS cart_checkout_items_money_legacy_update
    AFTER UPDATE OF unit_price_toman,line_total_toman ON cart_checkout_request_items
    WHEN NEW.unit_price_minor_units=OLD.unit_price_minor_units AND NEW.line_total_minor_units=OLD.line_total_minor_units
      AND (NEW.unit_price_toman<>OLD.unit_price_toman OR NEW.line_total_toman<>OLD.line_total_toman)
    BEGIN UPDATE cart_checkout_request_items SET unit_price_minor_units=NEW.unit_price_toman*10,
      line_total_minor_units=NEW.line_total_toman*10 WHERE id=NEW.id; END;

    CREATE TRIGGER IF NOT EXISTS commerce_order_items_money_insert
    BEFORE INSERT ON commerce_order_items
    WHEN NEW.line_total_minor_units <> NEW.unit_price_minor_units * NEW.quantity - NEW.discount_minor_units + NEW.tax_minor_units
      OR NEW.discount_minor_units > NEW.unit_price_minor_units * NEW.quantity
      OR NEW.currency_code <> (SELECT currency_code FROM commerce_orders WHERE id=NEW.order_id)
    BEGIN SELECT RAISE(ABORT,'commerce_order_item_money_reconciliation_failed'); END;
    CREATE TRIGGER IF NOT EXISTS commerce_order_items_money_update
    BEFORE UPDATE OF unit_price_minor_units,discount_minor_units,tax_minor_units,line_total_minor_units,currency_code,quantity,order_id
    ON commerce_order_items
    WHEN NEW.line_total_minor_units <> NEW.unit_price_minor_units * NEW.quantity - NEW.discount_minor_units + NEW.tax_minor_units
      OR NEW.discount_minor_units > NEW.unit_price_minor_units * NEW.quantity
      OR NEW.currency_code <> (SELECT currency_code FROM commerce_orders WHERE id=NEW.order_id)
    BEGIN SELECT RAISE(ABORT,'commerce_order_item_money_reconciliation_failed'); END;

    CREATE TRIGGER IF NOT EXISTS payment_transactions_currency_insert
    BEFORE INSERT ON payment_transactions
    WHEN NEW.currency_code <> (SELECT currency_code FROM commerce_orders WHERE id=NEW.order_id)
    BEGIN SELECT RAISE(ABORT,'payment_currency_mismatch'); END;
    CREATE TRIGGER IF NOT EXISTS payment_transactions_currency_update
    BEFORE UPDATE OF currency_code,order_id ON payment_transactions
    WHEN NEW.currency_code <> (SELECT currency_code FROM commerce_orders WHERE id=NEW.order_id)
    BEGIN SELECT RAISE(ABORT,'payment_currency_mismatch'); END;

    CREATE TRIGGER IF NOT EXISTS cart_checkout_requests_money_insert
    BEFORE INSERT ON cart_checkout_requests
    WHEN NEW.total_minor_units <> NEW.subtotal_minor_units - NEW.discount_minor_units + NEW.tax_minor_units + NEW.shipping_minor_units
      OR NEW.discount_minor_units > NEW.subtotal_minor_units
    BEGIN SELECT RAISE(ABORT,'cart_checkout_money_reconciliation_failed'); END;
    CREATE TRIGGER IF NOT EXISTS cart_checkout_requests_money_update
    BEFORE UPDATE OF subtotal_minor_units,discount_minor_units,tax_minor_units,shipping_minor_units,total_minor_units
    ON cart_checkout_requests
    WHEN NEW.total_minor_units <> NEW.subtotal_minor_units - NEW.discount_minor_units + NEW.tax_minor_units + NEW.shipping_minor_units
      OR NEW.discount_minor_units > NEW.subtotal_minor_units
    BEGIN SELECT RAISE(ABORT,'cart_checkout_money_reconciliation_failed'); END;

    CREATE TRIGGER IF NOT EXISTS cart_checkout_items_money_insert
    BEFORE INSERT ON cart_checkout_request_items
    WHEN NEW.line_total_minor_units <> NEW.unit_price_minor_units * NEW.quantity - NEW.discount_minor_units + NEW.tax_minor_units
      OR NEW.discount_minor_units > NEW.unit_price_minor_units * NEW.quantity
      OR NEW.currency_code <> (SELECT currency_code FROM cart_checkout_requests WHERE id=NEW.request_id)
    BEGIN SELECT RAISE(ABORT,'cart_checkout_item_money_reconciliation_failed'); END;
    CREATE TRIGGER IF NOT EXISTS cart_checkout_items_money_update
    BEFORE UPDATE OF unit_price_minor_units,discount_minor_units,tax_minor_units,line_total_minor_units,currency_code,quantity,request_id
    ON cart_checkout_request_items
    WHEN NEW.line_total_minor_units <> NEW.unit_price_minor_units * NEW.quantity - NEW.discount_minor_units + NEW.tax_minor_units
      OR NEW.discount_minor_units > NEW.unit_price_minor_units * NEW.quantity
      OR NEW.currency_code <> (SELECT currency_code FROM cart_checkout_requests WHERE id=NEW.request_id)
    BEGIN SELECT RAISE(ABORT,'cart_checkout_item_money_reconciliation_failed'); END;
  `);
}
