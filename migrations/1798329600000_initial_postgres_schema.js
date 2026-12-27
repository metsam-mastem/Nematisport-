export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE order_inquiries (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL CHECK (length(customer_name) BETWEEN 2 AND 120),
      phone TEXT NOT NULL CHECK (length(phone) BETWEEN 8 AND 24),
      email TEXT,
      inquiry_type TEXT NOT NULL CHECK (inquiry_type IN ('apparel_custom', 'print_job', 'wholesale')),
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
      details TEXT NOT NULL CHECK (length(details) BETWEEN 10 AND 5000),
      customer_user_id TEXT,
      scope_id TEXT,
      manager_note TEXT,
      updated_by TEXT,
      updated_at TIMESTAMPTZ,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL
    )
  `);

  pgm.sql(`
    CREATE TABLE products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL,
      name_fa TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description_fa TEXT,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TIMESTAMPTZ NOT NULL,
      CONSTRAINT products_slug_unique UNIQUE (slug)
    )
  `);

  pgm.sql(`
    CREATE TABLE product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      sku TEXT NOT NULL,
      size TEXT,
      color TEXT,
      price_toman BIGINT NOT NULL CHECK (price_toman >= 0),
      stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
      is_active BOOLEAN NOT NULL DEFAULT FALSE,
      CONSTRAINT product_variants_sku_unique UNIQUE (sku),
      CONSTRAINT product_variants_product_fk
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
    )
  `);

  pgm.sql(`
    CREATE TABLE commerce_orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL,
      idempotency_key TEXT NOT NULL,
      request_fingerprint TEXT,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      address TEXT,
      notes TEXT,
      subtotal_toman BIGINT NOT NULL CHECK (subtotal_toman >= 0),
      shipping_toman BIGINT NOT NULL DEFAULT 0,
      total_toman BIGINT NOT NULL CHECK (total_toman = subtotal_toman + shipping_toman),
      customer_user_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending_payment',
      created_at TIMESTAMPTZ NOT NULL,
      CONSTRAINT commerce_orders_order_number_unique UNIQUE (order_number),
      CONSTRAINT commerce_orders_idempotency_unique UNIQUE (idempotency_key)
    )
  `);

  pgm.sql(`
    CREATE TABLE commerce_order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      variant_id TEXT,
      product_name_snapshot TEXT NOT NULL,
      sku_snapshot TEXT,
      size_snapshot TEXT,
      color_snapshot TEXT,
      scope_id_snapshot TEXT,
      production_status TEXT NOT NULL DEFAULT 'pending',
      production_note TEXT,
      production_updated_by TEXT,
      production_updated_at TIMESTAMPTZ,
      unit_price_toman BIGINT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 1000),
      line_total_toman BIGINT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL,
      line_position INTEGER NOT NULL CHECK (line_position >= 0),
      CONSTRAINT commerce_order_items_order_line_position_unique UNIQUE (order_id, line_position),
      CONSTRAINT commerce_order_items_order_fk
        FOREIGN KEY (order_id) REFERENCES commerce_orders(id) ON DELETE RESTRICT,
      CONSTRAINT commerce_order_items_variant_fk
        FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
    )
  `);

  pgm.sql(`
    CREATE TABLE payment_transactions (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_reference TEXT,
      amount_toman BIGINT NOT NULL CHECK (amount_toman > 0),
      status TEXT NOT NULL DEFAULT 'initiated',
      idempotency_key TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL,
      verified_at TIMESTAMPTZ,
      CONSTRAINT payment_transactions_idempotency_unique UNIQUE (idempotency_key),
      CONSTRAINT payment_transactions_order_fk
        FOREIGN KEY (order_id) REFERENCES commerce_orders(id) ON DELETE RESTRICT
    )
  `);

  pgm.sql(`
    CREATE TABLE rate_limits (
      scope TEXT NOT NULL,
      key_hash TEXT NOT NULL,
      count INTEGER NOT NULL,
      reset_at BIGINT NOT NULL,
      CONSTRAINT rate_limits_pkey PRIMARY KEY (scope, key_hash)
    )
  `);

  pgm.sql(`
    CREATE TABLE audit_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL
    )
  `);

  pgm.sql(`
    CREATE TABLE cart_checkout_requests (
      id TEXT PRIMARY KEY,
      request_number TEXT NOT NULL,
      idempotency_key TEXT NOT NULL,
      request_fingerprint TEXT,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      address TEXT,
      notes TEXT,
      subtotal_toman BIGINT NOT NULL CHECK (subtotal_toman >= 0),
      customer_user_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending_confirmation',
      created_at TIMESTAMPTZ NOT NULL,
      CONSTRAINT cart_checkout_requests_request_number_unique UNIQUE (request_number),
      CONSTRAINT cart_checkout_requests_idempotency_unique UNIQUE (idempotency_key)
    )
  `);

  pgm.sql(`
    CREATE TABLE cart_checkout_request_items (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL,
      variant_id TEXT,
      product_name_snapshot TEXT NOT NULL,
      sku_snapshot TEXT,
      size_snapshot TEXT,
      color_snapshot TEXT,
      scope_id_snapshot TEXT,
      review_status TEXT NOT NULL DEFAULT 'pending',
      review_note TEXT,
      reviewed_by TEXT,
      reviewed_at TIMESTAMPTZ,
      unit_price_toman BIGINT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 1000),
      line_total_toman BIGINT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL,
      line_position INTEGER NOT NULL CHECK (line_position >= 0),
      CONSTRAINT cart_checkout_request_items_request_line_position_unique UNIQUE (request_id, line_position),
      CONSTRAINT cart_checkout_request_items_request_fk
        FOREIGN KEY (request_id) REFERENCES cart_checkout_requests(id) ON DELETE RESTRICT,
      CONSTRAINT cart_checkout_request_items_variant_fk
        FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
    )
  `);

  pgm.sql("CREATE INDEX product_variants_product_idx ON product_variants(product_id)");
  pgm.sql("CREATE INDEX products_status_category_idx ON products(status, category)");
  pgm.sql("CREATE INDEX order_inquiries_owner_scope_idx ON order_inquiries(customer_user_id, scope_id, created_at)");
  pgm.sql("CREATE INDEX commerce_orders_owner_idx ON commerce_orders(customer_user_id, created_at)");
  pgm.sql("CREATE INDEX cart_requests_owner_idx ON cart_checkout_requests(customer_user_id, created_at)");
  pgm.sql("CREATE INDEX cart_request_items_scope_idx ON cart_checkout_request_items(scope_id_snapshot, request_id)");
  pgm.sql("CREATE INDEX commerce_order_items_scope_idx ON commerce_order_items(scope_id_snapshot, order_id)");
};

export const down = (pgm) => {
  pgm.sql("DROP TABLE cart_checkout_request_items");
  pgm.sql("DROP TABLE cart_checkout_requests");
  pgm.sql("DROP TABLE audit_events");
  pgm.sql("DROP TABLE rate_limits");
  pgm.sql("DROP TABLE payment_transactions");
  pgm.sql("DROP TABLE commerce_order_items");
  pgm.sql("DROP TABLE commerce_orders");
  pgm.sql("DROP TABLE product_variants");
  pgm.sql("DROP TABLE products");
  pgm.sql("DROP TABLE order_inquiries");
};
