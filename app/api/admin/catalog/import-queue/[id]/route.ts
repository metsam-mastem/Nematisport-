import { getCurrentIdentitySession } from "@/lib/identity-server";
import { authorizeAccess } from "@/lib/identity-access.mjs";
import { transitionCatalogImportQueueEntry } from "@/lib/catalog-import-queue-store.mjs";
import { readJsonBody } from "@/lib/read-json-body.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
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
  const { id } = await context.params;
  if (!id || id.length > 160) return json({ error: "invalid_catalog_import_id" }, 422);
  try {
    const body = await readJsonBody(request) as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body) ||
        typeof body.state !== "string" || !Number.isSafeInteger(body.expectedRevision)) {
      return json({ error: "invalid_catalog_import_transition" }, 422);
    }
    const item = await transitionCatalogImportQueueEntry(id, body.state, {
      actorId: session.sub,
      expectedRevision: body.expectedRevision as number,
      note: body.note
    });
    return json({ item });
  } catch (error) {
    const code = error instanceof Error ? error.message : "catalog_import_transition_failed";
    const statuses: Record<string, number> = {
      catalog_import_not_found: 404,
      catalog_import_revision_conflict: 409,
      catalog_import_transition_invalid: 422,
      catalog_import_state_invalid: 422,
      catalog_import_next_state_invalid: 422,
      catalog_import_actor_required: 422
    };
    return json({ error: statuses[code] ? code : "catalog_import_transition_failed" }, statuses[code] ?? 503);
  }
}
