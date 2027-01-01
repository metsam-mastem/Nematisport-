export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE catalog_decisions (
      id TEXT PRIMARY KEY,
      candidate_id TEXT NOT NULL CHECK (length(candidate_id) BETWEEN 1 AND 160),
      stage TEXT NOT NULL CHECK (stage IN ('commercial', 'inventory', 'media_rights', 'catalog')),
      revision INTEGER NOT NULL CHECK (revision > 0),
      status TEXT NOT NULL CHECK (status IN ('approved', 'rejected')),
      actor_id TEXT NOT NULL CHECK (length(actor_id) BETWEEN 1 AND 200),
      evidence_ref TEXT,
      note TEXT,
      created_at TIMESTAMPTZ NOT NULL,
      CONSTRAINT catalog_decisions_revision_unique UNIQUE (candidate_id, stage, revision),
      CONSTRAINT catalog_decisions_approval_evidence CHECK (status <> 'approved' OR (evidence_ref IS NOT NULL AND length(trim(evidence_ref)) > 0))
    )
  `);
  pgm.sql("CREATE INDEX catalog_decisions_candidate_idx ON catalog_decisions(candidate_id, stage, revision DESC)");
  pgm.sql(`
    CREATE FUNCTION reject_catalog_decision_mutation() RETURNS trigger AS $$
    BEGIN
      RAISE EXCEPTION 'catalog_decision_immutable';
    END;
    $$ LANGUAGE plpgsql
  `);
  pgm.sql("CREATE TRIGGER catalog_decisions_no_update BEFORE UPDATE ON catalog_decisions FOR EACH ROW EXECUTE FUNCTION reject_catalog_decision_mutation()");
  pgm.sql("CREATE TRIGGER catalog_decisions_no_delete BEFORE DELETE ON catalog_decisions FOR EACH ROW EXECUTE FUNCTION reject_catalog_decision_mutation()");
};

export const down = (pgm) => {
  pgm.sql("DROP TABLE catalog_decisions");
  pgm.sql("DROP FUNCTION reject_catalog_decision_mutation()");
};
