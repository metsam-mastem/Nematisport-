import { randomUUID } from "node:crypto";
import { openLocalDatabase } from "./local-db.mjs";
import { getPostgresPool } from "./postgres-runtime.mjs";
import {
  createCatalogImportQueueItem,
  transitionCatalogImportQueueItem
} from "./catalog-import-queue.mjs";

function decodePayload(value) {
  if (typeof value === "string") return JSON.parse(value);
  return value ?? {};
}
function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    fingerprint: row.fingerprint,
    sourceRef: row.source_ref ?? row.sourceRef,
    state: row.state,
    revision: Number(row.revision),
    createdBy: row.created_by ?? row.createdBy,
    updatedBy: row.updated_by ?? row.updatedBy ?? null,
    note: row.note ?? null,
    payload: decodePayload(row.payload_json ?? row.payload),
    createdAt: row.created_at ?? row.createdAt,
    updatedAt: row.updated_at ?? row.updatedAt
  };
}
function modeOf(options) {
  const env = options.env ?? process.env;
  const mode = env.NEMATISPORT_PERSISTENCE ?? "sqlite";
  if (mode !== "sqlite" && mode !== "postgres") throw new Error("persistence_mode_invalid");
  if (mode === "postgres" && !(env.DATABASE_URL ?? "").trim()) throw new Error("postgres_persistence_requires_database_url");
  return { env, mode };
}
function sqliteRow(row) {
  return mapRow(row);
}

export async function createCatalogImportQueueEntry(draft, manifest, options = {}) {
  const { env, mode } = modeOf(options);
  const item = createCatalogImportQueueItem(draft, manifest, options);
  const payload = JSON.stringify({ draft, manifest });
  const now = item.createdAt;
  if (mode === "sqlite") {
    const db = openLocalDatabase(options.filename);
    db.exec("BEGIN IMMEDIATE");
    try {
      const existing = db.prepare("SELECT * FROM catalog_import_queue WHERE fingerprint=?").get(item.fingerprint);
      if (existing) { db.exec("COMMIT"); return { item: sqliteRow(existing), created: false }; }
      db.prepare(`INSERT INTO catalog_import_queue
        (id,fingerprint,source_ref,state,revision,created_by,payload_json,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?)`).run(item.id,item.fingerprint,item.sourceRef,item.state,item.revision,item.createdBy,payload,now,now);
      db.prepare(`INSERT INTO catalog_import_queue_events
        (id,queue_id,revision,from_state,to_state,actor_id,payload_json,created_at)
        VALUES(?,?,1,NULL,'imported',?,?,?)`).run(randomUUID(),item.id,item.createdBy,JSON.stringify({fingerprint:item.fingerprint,sourceRef:item.sourceRef}),now);
      db.exec("COMMIT");
      return { item: { ...item, payload: { draft, manifest } }, created: true };
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  }
  const pool = options.pool ?? getPostgresPool({ env });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const inserted = await client.query(`INSERT INTO catalog_import_queue
      (id,fingerprint,source_ref,state,revision,created_by,payload_json,created_at,updated_at)
      VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$8)
      ON CONFLICT (fingerprint) DO NOTHING RETURNING *`,
      [item.id,item.fingerprint,item.sourceRef,item.state,item.revision,item.createdBy,payload,now]);
    if (!inserted.rows[0]) {
      const existing = await client.query("SELECT * FROM catalog_import_queue WHERE fingerprint=$1",[item.fingerprint]);
      if (!existing.rows[0]) throw new Error("catalog_import_deduplication_race");
      await client.query("COMMIT");
      return { item: mapRow(existing.rows[0]), created: false };
    }
    await client.query(`INSERT INTO catalog_import_queue_events
      (id,queue_id,revision,from_state,to_state,actor_id,payload_json,created_at)
      VALUES($1,$2,1,NULL,'imported',$3,$4::jsonb,$5)`,
      [randomUUID(),item.id,item.createdBy,JSON.stringify({fingerprint:item.fingerprint,sourceRef:item.sourceRef}),now]);
    await client.query("COMMIT");
    return { item: { ...item, payload: { draft, manifest } }, created: true };
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

export async function listCatalogImportQueue(options = {}) {
  const { env, mode } = modeOf(options);
  if (mode === "sqlite") {
    return openLocalDatabase(options.filename).prepare(
      "SELECT * FROM catalog_import_queue ORDER BY updated_at DESC LIMIT 200"
    ).all().map(sqliteRow);
  }
  const pool = options.pool ?? getPostgresPool({ env });
  const result = await pool.query("SELECT * FROM catalog_import_queue ORDER BY updated_at DESC LIMIT 200");
  return result.rows.map(mapRow);
}

export async function transitionCatalogImportQueueEntry(id, nextState, options = {}) {
  const { env, mode } = modeOf(options);
  const actorId = typeof options.actorId === "string" ? options.actorId.trim() : "";
  if (!actorId) throw new Error("catalog_import_actor_required");
  const now = options.now ?? new Date().toISOString();
  if (mode === "sqlite") {
    const db = openLocalDatabase(options.filename);
    db.exec("BEGIN IMMEDIATE");
    try {
      const row = db.prepare("SELECT * FROM catalog_import_queue WHERE id=?").get(id);
      if (!row) throw new Error("catalog_import_not_found");
      const current = sqliteRow(row);
      const next = transitionCatalogImportQueueItem(current,nextState,{
        expectedRevision:options.expectedRevision,actorId,now,note:options.note,
        audit:options.audit,approvals:options.approvals
      });
      const updated = db.prepare(`UPDATE catalog_import_queue SET state=?,revision=?,updated_by=?,note=?,updated_at=?
        WHERE id=? AND revision=?`).run(next.state,next.revision,actorId,next.note,now,id,current.revision);
      if (updated.changes !== 1) throw new Error("catalog_import_revision_conflict");
      db.prepare(`INSERT INTO catalog_import_queue_events
        (id,queue_id,revision,from_state,to_state,actor_id,note,payload_json,created_at)
        VALUES(?,?,?,?,?,?,?,?,?)`).run(randomUUID(),id,next.revision,current.state,next.state,actorId,next.note,
          JSON.stringify({expectedRevision:options.expectedRevision}),now);
      db.exec("COMMIT");
      return { ...next, payload: current.payload };
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  }
  const pool = options.pool ?? getPostgresPool({ env });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query("SELECT * FROM catalog_import_queue WHERE id=$1 FOR UPDATE",[id]);
    if (!result.rows[0]) throw new Error("catalog_import_not_found");
    const current = mapRow(result.rows[0]);
    const next = transitionCatalogImportQueueItem(current,nextState,{
      expectedRevision:options.expectedRevision,actorId,now,note:options.note,
      audit:options.audit,approvals:options.approvals
    });
    await client.query(`UPDATE catalog_import_queue SET state=$1,revision=$2,updated_by=$3,note=$4,updated_at=$5
      WHERE id=$6 AND revision=$7`,[next.state,next.revision,actorId,next.note,now,id,current.revision]);
    await client.query(`INSERT INTO catalog_import_queue_events
      (id,queue_id,revision,from_state,to_state,actor_id,note,payload_json,created_at)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9)`,
      [randomUUID(),id,next.revision,current.state,next.state,actorId,next.note,
        JSON.stringify({expectedRevision:options.expectedRevision}),now]);
    await client.query("COMMIT");
    return { ...next, payload: current.payload };
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}
