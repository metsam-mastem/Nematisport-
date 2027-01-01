import { getCurrentIdentitySession } from "@/lib/identity-server";
import { authorizeAccess } from "@/lib/identity-access.mjs";
import { createCatalogImportQueueEntry, listCatalogImportQueue } from "@/lib/catalog-import-queue-store.mjs";
import { readJsonBody } from "@/lib/read-json-body.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
export async function GET() {
  const session = await getCurrentIdentitySession();
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!authorizeAccess(session, "catalog:read:any")) return json({ error: "forbidden" }, 403);
  try {
    return json({ items: await listCatalogImportQueue() });
  } catch {
    return json({ error: "catalog_import_queue_unavailable" }, 503);
  }
}
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  try {
    if (!origin || new URL(origin).origin !== new URL(request.url).origin) return json({ error: "invalid_origin" }, 403);
  } catch {
    return json({ error: "invalid_origin" }, 403);
  }
  const session = await getCurrentIdentitySession();
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!authorizeAccess(session, "catalog:update:any")) return json({ error: "forbidden" }, 403);
  try {
    const body = await readJsonBody(request) as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body) || !body.draft || !body.manifest ||
        typeof body.sourceRef !== "string") return json({ error: "invalid_catalog_import" }, 422);
    const result = await createCatalogImportQueueEntry(body.draft, body.manifest, {
      actorId: session.sub, sourceRef: body.sourceRef
    });
    return json(result, result.created ? 201 : 200);
  } catch (error) {
    const code = error instanceof Error ? error.message : "catalog_import_failed";
    const status = code === "catalog_import_source_ref_required" || code === "catalog_import_actor_required" ? 422 : 503;
    return json({ error: status === 422 ? code : "catalog_import_failed" }, status);
  }
}
