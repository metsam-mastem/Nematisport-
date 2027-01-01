import { getCurrentIdentitySession } from "@/lib/identity-server";
import { authorizeAccess } from "@/lib/identity-access.mjs";
import { listCatalogDecisions, recordCatalogDecision } from "@/lib/catalog-decision-ledger.mjs";
import { readJsonBody } from "@/lib/read-json-body.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ candidateId: string }> };

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
async function resolveCandidate(context: Context) {
  const params = await context.params;
  const candidateId = typeof params?.candidateId === "string" ? params.candidateId.trim() : "";
  if (!candidateId || candidateId.length > 160) return null;
  return candidateId;
}

export async function GET(_request: Request, context: Context) {
  const session = await getCurrentIdentitySession();
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!authorizeAccess(session, "catalog:read:any")) return json({ error: "forbidden" }, 403);
  const candidateId = await resolveCandidate(context);
  if (!candidateId) return json({ error: "invalid_catalog_candidate" }, 422);
  try {
    return json({ candidateId, decisions: await listCatalogDecisions(candidateId) });
  } catch {
    return json({ error: "catalog_decisions_unavailable" }, 503);
  }
}

export async function POST(request: Request, context: Context) {
  const origin = request.headers.get("origin");
  try {
    if (!origin || new URL(origin).origin !== new URL(request.url).origin) return json({ error: "invalid_origin" }, 403);
  } catch {
    return json({ error: "invalid_origin" }, 403);
  }
  const session = await getCurrentIdentitySession();
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!authorizeAccess(session, "catalog:update:any")) return json({ error: "forbidden" }, 403);
  const candidateId = await resolveCandidate(context);
  if (!candidateId) return json({ error: "invalid_catalog_candidate" }, 422);

  let body: Record<string, unknown>;
  try {
    const value = await readJsonBody(request);
    if (!value || typeof value !== "object" || Array.isArray(value)) return json({ error: "invalid_catalog_decision" }, 422);
    body = value as Record<string, unknown>;
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  try {
    const decision = await recordCatalogDecision({
      candidateId,
      stage: body.stage,
      status: body.status,
      actorId: session.sub,
      evidenceRef: body.evidenceRef,
      note: body.note,
    });
    return json({ decision }, 201);
  } catch (error) {
    const code = error instanceof Error ? error.message : "catalog_decision_failed";
    const known: Record<string, number> = {
      invalid_catalog_candidate: 422,
      invalid_catalog_stage: 422,
      invalid_catalog_decision: 422,
      invalid_catalog_actor: 422,
      catalog_evidence_required: 422,
      invalid_catalog_evidence: 422,
      invalid_manager_note: 422,
      persistence_mode_invalid: 503,
      postgres_persistence_requires_database_url: 503,
    };
    return json({ error: known[code] ? code : "catalog_decision_failed" }, known[code] ?? 503);
  }
}
