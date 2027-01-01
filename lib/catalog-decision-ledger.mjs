import { randomUUID } from "node:crypto";
import { recordCatalogDecision as recordSqliteDecision, listCatalogDecisions as listSqliteDecisions } from "./local-db.mjs";
import { getPostgresPool } from "./postgres-runtime.mjs";

const STAGES = new Set(["commercial", "inventory", "media_rights", "catalog"]);
function normalize(input) {
  const candidateId = typeof input.candidateId === "string" ? input.candidateId.trim() : "";
  const actorId = typeof input.actorId === "string" ? input.actorId.trim() : "";
  const evidenceRef = typeof input.evidenceRef === "string" ? input.evidenceRef.trim() || null : null;
  const note = typeof input.note === "string" ? input.note.trim().slice(0, 1000) || null : null;
  if (!candidateId || candidateId.length > 160) throw new Error("invalid_catalog_candidate");
  if (!STAGES.has(input.stage)) throw new Error("invalid_catalog_stage");
  if (!["approved", "rejected"].includes(input.status)) throw new Error("invalid_catalog_decision");
  if (!actorId || actorId.length > 200) throw new Error("invalid_catalog_actor");
  if (input.status === "approved" && !evidenceRef) throw new Error("catalog_evidence_required");
  if (evidenceRef && evidenceRef.length > 500) throw new Error("invalid_catalog_evidence");
  if (input.note !== undefined && input.note !== null && typeof input.note !== "string") throw new Error("invalid_manager_note");
  return { candidateId, stage: input.stage, status: input.status, actorId, evidenceRef, note };
}

export async function recordCatalogDecision(input, options = {}) {
  const value = normalize(input);
  const env = options.env ?? process.env;
  const mode = env.NEMATISPORT_PERSISTENCE ?? "sqlite";
  if (mode === "sqlite") {
    return recordSqliteDecision(value.candidateId, value.stage, value.status, value.actorId, value.evidenceRef, value.note, options.filename);
  }
  if (mode !== "postgres") throw new Error("persistence_mode_invalid");
  if (typeof env.DATABASE_URL !== "string" || !env.DATABASE_URL.trim()) throw new Error("postgres_persistence_requires_database_url");

  const pool = options.pool ?? getPostgresPool({ env });
  const client = await pool.connect();
  const now = new Date().toISOString();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [value.candidateId + ":" + value.stage]);
    const current = await client.query(
      "SELECT COALESCE(MAX(revision), 0)::int AS revision FROM catalog_decisions WHERE candidate_id=$1 AND stage=$2",
      [value.candidateId, value.stage]
    );
    const revision = Number(current.rows[0].revision) + 1;
    const id = randomUUID();
    await client.query(
      "INSERT INTO catalog_decisions(id,candidate_id,stage,revision,status,actor_id,evidence_ref,note,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [id, value.candidateId, value.stage, revision, value.status, value.actorId, value.evidenceRef, value.note, now]
    );
    await client.query(
      "INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES($1,$2,$3,$4,$5::jsonb,$6)",
      [randomUUID(), "catalog.decision.recorded", "catalog_candidate", value.candidateId,
        JSON.stringify({ decision_id: id, stage: value.stage, revision, status: value.status, actor_id: value.actorId, evidence_ref: value.evidenceRef }), now]
    );
    await client.query("COMMIT");
    return { id, ...value, revision, createdAt: now };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function listCatalogDecisions(candidateId, options = {}) {
  const candidate = typeof candidateId === "string" ? candidateId.trim() : "";
  if (!candidate || candidate.length > 160) throw new Error("invalid_catalog_candidate");
  const env = options.env ?? process.env;
  const mode = env.NEMATISPORT_PERSISTENCE ?? "sqlite";
  if (mode === "sqlite") return listSqliteDecisions(candidate, options.filename);
  if (mode !== "postgres") throw new Error("persistence_mode_invalid");
  if (typeof env.DATABASE_URL !== "string" || !env.DATABASE_URL.trim()) throw new Error("postgres_persistence_requires_database_url");
  const pool = options.pool ?? getPostgresPool({ env });
  const result = await pool.query(
    "SELECT id,candidate_id AS \"candidateId\",stage,revision,status,actor_id AS \"actorId\",evidence_ref AS \"evidenceRef\",note,created_at AS \"createdAt\" FROM catalog_decisions WHERE candidate_id=$1 ORDER BY stage,revision",
    [candidate]
  );
  return result.rows;
}
