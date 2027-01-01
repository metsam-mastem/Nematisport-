export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE product_variants
      ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'IRR'
        CHECK (currency_code ~ '^[A-Z]{3}$'),
      ADD COLUMN price_minor_units BIGINT NOT NULL DEFAULT 0
        CHECK (price_minor_units >= 0);

    ALTER TABLE commerce_orders
      ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'IRR'
        CHECK (currency_code ~ '^[A-Z]{3}$'),
      ADD COLUMN subtotal_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (subtotal_minor_units >= 0),
      ADD COLUMN discount_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (discount_minor_units >= 0),
      ADD COLUMN tax_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (tax_minor_units >= 0),
      ADD COLUMN shipping_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (shipping_minor_units >= 0),
      ADD COLUMN total_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (total_minor_units >= 0);

    ALTER TABLE commerce_order_items
      ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'IRR'
        CHECK (currency_code ~ '^[A-Z]{3}$'),
      ADD COLUMN unit_price_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (unit_price_minor_units >= 0),
      ADD COLUMN discount_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (discount_minor_units >= 0),
      ADD COLUMN tax_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (tax_minor_units >= 0),
      ADD COLUMN line_total_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (line_total_minor_units >= 0);

    ALTER TABLE payment_transactions
      ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'IRR'
        CHECK (currency_code ~ '^[A-Z]{3}$'),
      ADD COLUMN amount_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (amount_minor_units >= 0);

    ALTER TABLE cart_checkout_requests
      ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'IRR'
        CHECK (currency_code ~ '^[A-Z]{3} BIGINT NOT NULL DEFAULT 0 CHECK (discount_minor_units >= 0),
      ADD COLUMN tax_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (tax_minor_units >= 0),
      ADD COLUMN shipping_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (shipping_minor_units >= 0),
      ADD COLUMN total_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (total_minor_units >= 0);

    ALTER TABLE cart_checkout_request_items
      ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'IRR'
        CHECK (currency_code ~ '^[A-Z]{3}$'),
      ADD COLUMN unit_price_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (unit_price_minor_units >= 0),
      ADD COLUMN discount_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (discount_minor_units >= 0),
      ADD COLUMN tax_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (tax_minor_units >= 0),
      ADD COLUMN line_total_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (line_total_minor_units >= 0);

    UPDATE product_variants SET price_minor_units = price_toman * 10 WHERE price_minor_units = 0 AND price_toman > 0;
    UPDATE commerce_orders SET
      subtotal_minor_units = subtotal_toman * 10,
      shipping_minor_units = shipping_toman * 10,
      total_minor_units = total_toman * 10;
    UPDATE commerce_order_items SET
      unit_price_minor_units = unit_price_toman * 10,
      line_total_minor_units = line_total_toman * 10;
    UPDATE payment_transactions SET amount_minor_units = amount_toman * 10;
    UPDATE cart_checkout_requests SET
      subtotal_minor_units = subtotal_toman * 10,
      total_minor_units = subtotal_toman * 10;
    UPDATE cart_checkout_request_items SET
      unit_price_minor_units = unit_price_toman * 10,
      line_total_minor_units = line_total_toman * 10;

    ALTER TABLE commerce_orders ADD CONSTRAINT commerce_orders_money_total_check
      CHECK (total_minor_units = subtotal_minor_units - discount_minor_units + tax_minor_units + shipping_minor_units
        AND discount_minor_units <= subtotal_minor_units);
    ALTER TABLE commerce_order_items ADD CONSTRAINT commerce_order_items_money_total_check
      CHECK (line_total_minor_units = unit_price_minor_units * quantity - discount_minor_units + tax_minor_units
        AND discount_minor_units <= unit_price_minor_units * quantity);
    ALTER TABLE cart_checkout_requests ADD CONSTRAINT cart_checkout_requests_money_total_check
      CHECK (total_minor_units = subtotal_minor_units - discount_minor_units + tax_minor_units + shipping_minor_units
        AND discount_minor_units <= subtotal_minor_units);
    ALTER TABLE cart_checkout_request_items ADD CONSTRAINT cart_checkout_request_items_money_total_check
      CHECK (line_total_minor_units = unit_price_minor_units * quantity - discount_minor_units + tax_minor_units
        AND discount_minor_units <= unit_price_minor_units * quantity);

    CREATE INDEX product_variants_currency_price_idx ON product_variants(currency_code, price_minor_units);
    CREATE INDEX commerce_orders_currency_created_idx ON commerce_orders(currency_code, created_at);
    CREATE INDEX payment_transactions_currency_status_idx ON payment_transactions(currency_code, status);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP INDEX IF EXISTS payment_transactions_currency_status_idx;
    DROP INDEX IF EXISTS commerce_orders_currency_created_idx;
    DROP INDEX IF EXISTS product_variants_currency_price_idx;
    ALTER TABLE cart_checkout_request_items DROP CONSTRAINT IF EXISTS cart_checkout_request_items_money_total_check;
    ALTER TABLE cart_checkout_requests DROP CONSTRAINT IF EXISTS cart_checkout_requests_money_total_check;
    ALTER TABLE commerce_order_items DROP CONSTRAINT IF EXISTS commerce_order_items_money_total_check;
    ALTER TABLE commerce_orders DROP CONSTRAINT IF EXISTS commerce_orders_money_total_check;
    ALTER TABLE cart_checkout_request_items DROP COLUMN IF EXISTS line_total_minor_units, DROP COLUMN IF EXISTS tax_minor_units,
      DROP COLUMN IF EXISTS discount_minor_units, DROP COLUMN IF EXISTS unit_price_minor_units, DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE cart_checkout_requests DROP COLUMN IF EXISTS total_minor_units, DROP COLUMN IF EXISTS shipping_minor_units,
      DROP COLUMN IF EXISTS tax_minor_units, DROP COLUMN IF EXISTS discount_minor_units, DROP COLUMN IF EXISTS subtotal_minor_units,
      DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE payment_transactions DROP COLUMN IF EXISTS amount_minor_units, DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE commerce_order_items DROP COLUMN IF EXISTS line_total_minor_units, DROP COLUMN IF EXISTS tax_minor_units,
      DROP COLUMN IF EXISTS discount_minor_units, DROP COLUMN IF EXISTS unit_price_minor_units, DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE commerce_orders DROP COLUMN IF EXISTS total_minor_units, DROP COLUMN IF EXISTS shipping_minor_units,
      DROP COLUMN IF EXISTS tax_minor_units, DROP COLUMN IF EXISTS discount_minor_units, DROP COLUMN IF EXISTS subtotal_minor_units,
      DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE product_variants DROP COLUMN IF EXISTS price_minor_units, DROP COLUMN IF EXISTS currency_code;
  `);
};
),
      ADD COLUMN subtotal_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (subtotal_minor_units >= 0),
      ADD COLUMN discount_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (discount_minor_units >= 0),
      ADD COLUMN tax_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (tax_minor_units >= 0),
      ADD COLUMN shipping_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (shipping_minor_units >= 0),
      ADD COLUMN total_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (total_minor_units >= 0);

    ALTER TABLE cart_checkout_request_items
      ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'IRR'
        CHECK (currency_code ~ '^[A-Z]{3}$'),
      ADD COLUMN unit_price_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (unit_price_minor_units >= 0),
      ADD COLUMN discount_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (discount_minor_units >= 0),
      ADD COLUMN tax_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (tax_minor_units >= 0),
      ADD COLUMN line_total_minor_units BIGINT NOT NULL DEFAULT 0 CHECK (line_total_minor_units >= 0);

    UPDATE product_variants SET price_minor_units = price_toman * 10 WHERE price_minor_units = 0 AND price_toman > 0;
    UPDATE commerce_orders SET
      subtotal_minor_units = subtotal_toman * 10,
      shipping_minor_units = shipping_toman * 10,
      total_minor_units = total_toman * 10;
    UPDATE commerce_order_items SET
      unit_price_minor_units = unit_price_toman * 10,
      line_total_minor_units = line_total_toman * 10;
    UPDATE payment_transactions SET amount_minor_units = amount_toman * 10;
    UPDATE cart_checkout_requests SET
      subtotal_minor_units = subtotal_toman * 10,
      total_minor_units = subtotal_toman * 10;
    UPDATE cart_checkout_request_items SET
      unit_price_minor_units = unit_price_toman * 10,
      line_total_minor_units = line_total_toman * 10;

    ALTER TABLE commerce_orders ADD CONSTRAINT commerce_orders_money_total_check
      CHECK (total_minor_units = subtotal_minor_units - discount_minor_units + tax_minor_units + shipping_minor_units
        AND discount_minor_units <= subtotal_minor_units);
    ALTER TABLE commerce_order_items ADD CONSTRAINT commerce_order_items_money_total_check
      CHECK (line_total_minor_units = unit_price_minor_units * quantity - discount_minor_units + tax_minor_units
        AND discount_minor_units <= unit_price_minor_units * quantity);
    ALTER TABLE cart_checkout_requests ADD CONSTRAINT cart_checkout_requests_money_total_check
      CHECK (total_minor_units = subtotal_minor_units - discount_minor_units + tax_minor_units + shipping_minor_units
        AND discount_minor_units <= subtotal_minor_units);
    ALTER TABLE cart_checkout_request_items ADD CONSTRAINT cart_checkout_request_items_money_total_check
      CHECK (line_total_minor_units = unit_price_minor_units * quantity - discount_minor_units + tax_minor_units
        AND discount_minor_units <= unit_price_minor_units * quantity);

    CREATE INDEX product_variants_currency_price_idx ON product_variants(currency_code, price_minor_units);
    CREATE INDEX commerce_orders_currency_created_idx ON commerce_orders(currency_code, created_at);
    CREATE INDEX payment_transactions_currency_status_idx ON payment_transactions(currency_code, status);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP INDEX IF EXISTS payment_transactions_currency_status_idx;
    DROP INDEX IF EXISTS commerce_orders_currency_created_idx;
    DROP INDEX IF EXISTS product_variants_currency_price_idx;
    ALTER TABLE cart_checkout_request_items DROP CONSTRAINT IF EXISTS cart_checkout_request_items_money_total_check;
    ALTER TABLE cart_checkout_requests DROP CONSTRAINT IF EXISTS cart_checkout_requests_money_total_check;
    ALTER TABLE commerce_order_items DROP CONSTRAINT IF EXISTS commerce_order_items_money_total_check;
    ALTER TABLE commerce_orders DROP CONSTRAINT IF EXISTS commerce_orders_money_total_check;
    ALTER TABLE cart_checkout_request_items DROP COLUMN IF EXISTS line_total_minor_units, DROP COLUMN IF EXISTS tax_minor_units,
      DROP COLUMN IF EXISTS discount_minor_units, DROP COLUMN IF EXISTS unit_price_minor_units, DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE cart_checkout_requests DROP COLUMN IF EXISTS total_minor_units, DROP COLUMN IF EXISTS shipping_minor_units,
      DROP COLUMN IF EXISTS tax_minor_units, DROP COLUMN IF EXISTS discount_minor_units, DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE payment_transactions DROP COLUMN IF EXISTS amount_minor_units, DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE commerce_order_items DROP COLUMN IF EXISTS line_total_minor_units, DROP COLUMN IF EXISTS tax_minor_units,
      DROP COLUMN IF EXISTS discount_minor_units, DROP COLUMN IF EXISTS unit_price_minor_units, DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE commerce_orders DROP COLUMN IF EXISTS total_minor_units, DROP COLUMN IF EXISTS shipping_minor_units,
      DROP COLUMN IF EXISTS tax_minor_units, DROP COLUMN IF EXISTS discount_minor_units, DROP COLUMN IF EXISTS subtotal_minor_units,
      DROP COLUMN IF EXISTS currency_code;
    ALTER TABLE product_variants DROP COLUMN IF EXISTS price_minor_units, DROP COLUMN IF EXISTS currency_code;
  `);
};
