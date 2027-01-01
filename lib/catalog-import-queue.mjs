import { createHash, randomUUID } from "node:crypto";

export const CATALOG_IMPORT_STATES = Object.freeze([
  "imported",
  "needs_review",
  "verified",
  "approved",
  "published",
  "rejected"
]);

const TRANSITIONS = Object.freeze({
  imported: new Set(["needs_review", "rejected"]),
  needs_review: new Set(["verified", "rejected"]),
  verified: new Set(["needs_review", "approved", "rejected"]),
  approved: new Set(["needs_review", "published", "rejected"]),
  published: new Set(["needs_review"]),
  rejected: new Set(["needs_review"])
});

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalize(value[key])]));
  }
  return value;
}

/** Stable digest for deduplicating the same imported source payload. */
export function fingerprintCatalogImport(draft, manifest) {
  const payload = JSON.stringify(canonicalize({ draft, manifest }));
  return createHash("sha256").update(payload).digest("hex");
}

/**
 * Create a review-queue envelope. The payload is retained by the caller's
 * persistence layer; this function never publishes or mutates catalogue rows.
 */
export function createCatalogImportQueueItem(draft, manifest, options = {}) {
  const fingerprint = fingerprintCatalogImport(draft, manifest);
  const sourceRef = typeof options.sourceRef === "string" ? options.sourceRef.trim() : "";
  const actorId = typeof options.actorId === "string" ? options.actorId.trim() : "";
  if (!sourceRef || sourceRef.length > 500) throw new Error("catalog_import_source_ref_required");
  if (!actorId || actorId.length > 200) throw new Error("catalog_import_actor_required");
  return {
    id: options.id ?? randomUUID(),
    fingerprint,
    sourceRef,
    state: "imported",
    revision: 1,
    createdBy: actorId,
    createdAt: options.now ?? new Date().toISOString(),
    updatedAt: options.now ?? new Date().toISOString()
  };
}

/**
 * Validate a single optimistic state transition. Publication requires all
 * four approval stages and a clean import audit; this module does not write
 * product or variant records.
 */
export function transitionCatalogImportQueueItem(item, nextState, options = {}) {
  if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("catalog_import_item_invalid");
  if (!CATALOG_IMPORT_STATES.includes(item.state)) throw new Error("catalog_import_state_invalid");
  if (!CATALOG_IMPORT_STATES.includes(nextState)) throw new Error("catalog_import_next_state_invalid");
  if (!Number.isSafeInteger(item.revision) || item.revision < 1) throw new Error("catalog_import_revision_invalid");
  if (options.expectedRevision !== item.revision) throw new Error("catalog_import_revision_conflict");
  const actorId = typeof options.actorId === "string" ? options.actorId.trim() : "";
  if (!actorId || actorId.length > 200) throw new Error("catalog_import_actor_required");
  if (!TRANSITIONS[item.state].has(nextState)) throw new Error("catalog_import_transition_invalid");
  if (nextState === "published") {
    if (options.audit?.publishable !== true) throw new Error("catalog_import_audit_blocked");
    const required = ["commercial", "inventory", "media_rights", "catalog"];
    const approvals = options.approvals;
    if (!approvals || required.some((stage) => approvals[stage]?.status !== "approved" || !approvals[stage]?.evidenceRef)) {
      throw new Error("catalog_import_approvals_incomplete");
    }
  }
  const now = options.now ?? new Date().toISOString();
  return {
    ...item,
    state: nextState,
    revision: item.revision + 1,
    updatedBy: actorId,
    updatedAt: now,
    note: typeof options.note === "string" ? options.note.trim().slice(0, 1000) || null : null
  };
}
