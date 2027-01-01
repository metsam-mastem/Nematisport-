import { NextResponse } from "next/server";
import { getCurrentIdentitySession } from "@/lib/identity-server";
import { decideQuotation } from "@/lib/quotation-store.mjs";
import { readJsonBody } from "@/lib/read-json-body.mjs";

export const runtime = "nodejs";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request, context: { params: Promise<{ quotationId: string }> }) {
  const origin = request.headers.get("origin");
  if (!origin) return json({ error: "invalid_origin" }, 403);
  try {
    if (new URL(origin).origin !== new URL(request.url).origin) return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  } catch { return NextResponse.json({ error: "invalid_origin" }, { status: 403 }); }
  const session = await getCurrentIdentitySession();
  if (!session) return json({ error: "unauthorized" }, 401);
  let payload: unknown;
  try { payload = await readJsonBody(request); }
  catch { return json({ error: "invalid_request_body" }, 400); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return json({ error: "invalid_payload" }, 422);
  const input = payload as Record<string, unknown>;
  const { quotationId } = await context.params;
  try {
    const quotation = decideQuotation({
      actorSession: session, quotationId, decision: input.decision as "accepted" | "rejected",
      revisionNumber: input.revisionNumber as number | undefined,
      channel: typeof input.channel === "string" ? input.channel : "customer_portal"
    });
    return json({ quotation });
  } catch (error) {
    const code = error instanceof Error ? error.message : "quotation_decision_failed";
    const status = code === "forbidden" ? 403 : code === "quotation_not_found" ? 404 : code.startsWith("invalid_") ? 422 : 409;
    return json({ error: code }, status);
  }
}
