export const up = (pgm) => {
  pgm.sql(`CREATE TABLE artwork_assets (
    id TEXT PRIMARY KEY,
    inquiry_id TEXT NOT NULL,
    owner_user_id TEXT NOT NULL,
    uploaded_by TEXT NOT NULL,
    original_name TEXT NOT NULL CHECK (length(original_name) BETWEEN 1 AND 180),
    extension TEXT NOT NULL CHECK (extension IN ('pdf','jpg','jpeg','png','tif','tiff','webp')),
    mime_type TEXT NOT NULL CHECK (mime_type IN ('application/pdf','image/jpeg','image/png','image/tiff','image/webp')),
    byte_size INTEGER NOT NULL CHECK (byte_size BETWEEN 1 AND 52428800),
    sha256 TEXT NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}
    storage_provider TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    upload_status TEXT NOT NULL DEFAULT 'quarantined' CHECK (upload_status IN ('quarantined','stored','failed','deleted')),
    scan_status TEXT NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending','clean','infected','error')),
    content_status TEXT NOT NULL DEFAULT 'pending' CHECK (content_status IN ('pending','normalized','blocked')),
    review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','approved','changes_requested','rejected')),
    scan_engine TEXT,
    scan_result TEXT,
    scan_completed_at TIMESTAMPTZ,
    normalized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT artwork_assets_storage_key_unique UNIQUE(storage_key),
    CONSTRAINT artwork_assets_inquiry_fk FOREIGN KEY(inquiry_id) REFERENCES order_inquiries(id) ON DELETE RESTRICT
  )`);
  pgm.sql(`CREATE TABLE artwork_review_events (
    id TEXT PRIMARY KEY,
    artwork_asset_id TEXT NOT NULL,
    actor_user_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('approved','changes_requested','rejected')),
    note TEXT NOT NULL DEFAULT '' CHECK (length(note)<=1000),
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT artwork_review_events_asset_fk FOREIGN KEY(artwork_asset_id) REFERENCES artwork_assets(id) ON DELETE RESTRICT
  )`);
  pgm.sql("CREATE INDEX artwork_assets_owner_inquiry_idx ON artwork_assets(owner_user_id,inquiry_id,created_at)");
  pgm.sql("CREATE INDEX artwork_assets_review_queue_idx ON artwork_assets(review_status,scan_status,content_status,created_at)");
  pgm.sql("CREATE INDEX artwork_review_events_asset_idx ON artwork_review_events(artwork_asset_id,created_at)");
  pgm.sql(`CREATE FUNCTION prevent_artwork_review_event_mutation() RETURNS trigger AS $
    BEGIN
      RAISE EXCEPTION 'artwork_review_events_append_only';
    END;
  $ LANGUAGE plpgsql`);
  pgm.sql("CREATE TRIGGER artwork_review_events_append_only BEFORE UPDATE OR DELETE ON artwork_review_events FOR EACH ROW EXECUTE FUNCTION prevent_artwork_review_event_mutation()");
};

export const down = (pgm) => {
  pgm.sql("DROP TRIGGER artwork_review_events_append_only ON artwork_review_events");
  pgm.sql("DROP FUNCTION prevent_artwork_review_event_mutation()");
  pgm.sql("DROP TABLE artwork_review_events");
  pgm.sql("DROP TABLE artwork_assets");
};
),
    storage_provider TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    upload_status TEXT NOT NULL DEFAULT 'quarantined' CHECK (upload_status IN ('quarantined','stored','failed','deleted')),
    scan_status TEXT NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending','clean','infected','error')),
    content_status TEXT NOT NULL DEFAULT 'pending' CHECK (content_status IN ('pending','normalized','blocked')),
    review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','approved','changes_requested','rejected')),
    scan_engine TEXT,
    scan_result TEXT,
    scan_completed_at TIMESTAMPTZ,
    normalized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT artwork_assets_storage_key_unique UNIQUE(storage_key),
    CONSTRAINT artwork_assets_inquiry_fk FOREIGN KEY(inquiry_id) REFERENCES order_inquiries(id) ON DELETE RESTRICT
  )`);
  pgm.sql(`CREATE TABLE artwork_review_events (
    id TEXT PRIMARY KEY,
    artwork_asset_id TEXT NOT NULL,
    actor_user_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('approved','changes_requested','rejected')),
    note TEXT NOT NULL DEFAULT '' CHECK (length(note)<=1000),
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT artwork_review_events_asset_fk FOREIGN KEY(artwork_asset_id) REFERENCES artwork_assets(id) ON DELETE RESTRICT
  )`);
  pgm.sql("CREATE INDEX artwork_assets_owner_inquiry_idx ON artwork_assets(owner_user_id,inquiry_id,created_at)");
  pgm.sql("CREATE INDEX artwork_assets_review_queue_idx ON artwork_assets(review_status,scan_status,content_status,created_at)");
  pgm.sql("CREATE INDEX artwork_review_events_asset_idx ON artwork_review_events(artwork_asset_id,created_at)");
};

export const down = (pgm) => {
  pgm.sql("DROP TABLE artwork_review_events");
  pgm.sql("DROP TABLE artwork_assets");
};
