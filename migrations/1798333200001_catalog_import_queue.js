export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE catalog_import_queue (
      id TEXT PRIMARY KEY,
      fingerprint TEXT NOT NULL UNIQUE CHECK (length(fingerprint) = 64),
      source_ref TEXT NOT NULL CHECK (length(source_ref) BETWEEN 1 AND 500),
      state TEXT NOT NULL CHECK (state IN ('imported','needs_review','verified','approved','published','rejected')),
      revision INTEGER NOT NULL CHECK (revision > 0),
      created_by TEXT NOT NULL CHECK (length(created_by) BETWEEN 1 AND 200),
      updated_by TEXT,
      note TEXT,
      payload_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL
    )
  `);
  pgm.sql("CREATE INDEX catalog_import_queue_state_updated_idx ON catalog_import_queue(state, updated_at DESC)");
  pgm.sql(`
    CREATE TABLE catalog_import_queue_events (
      id TEXT PRIMARY KEY,
      queue_id TEXT NOT NULL,
      revision INTEGER NOT NULL CHECK (revision > 0),
      from_state TEXT,
      to_state TEXT NOT NULL CHECK (to_state IN ('imported','needs_review','verified','approved','published','rejected')),
      actor_id TEXT NOT NULL CHECK (length(actor_id) BETWEEN 1 AND 200),
      note TEXT,
      payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL,
      CONSTRAINT catalog_import_queue_events_revision_unique UNIQUE (queue_id, revision),
      CONSTRAINT catalog_import_queue_events_queue_fk
        FOREIGN KEY (queue_id) REFERENCES catalog_import_queue(id) ON DELETE RESTRICT
    )
  `);
  pgm.sql("CREATE INDEX catalog_import_queue_events_queue_idx ON catalog_import_queue_events(queue_id, revision)");
  pgm.sql(`
    CREATE FUNCTION reject_catalog_import_event_mutation() RETURNS trigger AS $$
    BEGIN
      RAISE EXCEPTION 'catalog_import_event_immutable';
    END;
    $$ LANGUAGE plpgsql
  `);
  pgm.sql("CREATE TRIGGER catalog_import_queue_events_no_update BEFORE UPDATE ON catalog_import_queue_events FOR EACH ROW EXECUTE FUNCTION reject_catalog_import_event_mutation()");
  pgm.sql("CREATE TRIGGER catalog_import_queue_events_no_delete BEFORE DELETE ON catalog_import_queue_events FOR EACH ROW EXECUTE FUNCTION reject_catalog_import_event_mutation()");
};

export const down = (pgm) => {
  pgm.sql("DROP TABLE catalog_import_queue_events");
  pgm.sql("DROP TABLE catalog_import_queue");
  pgm.sql("DROP FUNCTION reject_catalog_import_event_mutation()");
};
