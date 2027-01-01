import { NextResponse } from "next/server";
import { getCurrentIdentitySession } from "@/lib/identity-server";
import { createQuotationRevision } from "@/lib/quotation-store.mjs";
import { readJsonBody } from "@/lib/read-json-body.mjs";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ inquiryId: string }> }) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
    } catch { return NextResponse.json({ error: "invalid_origin" }, { status: 403 }); }
  }
  const session = await getCurrentIdentitySession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let payload: unknown;
  try { payload = await readJsonBody(request); }
  catch { return NextResponse.json({ error: "invalid_request_body" }, { status: 400 }); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return NextResponse.json({ error: "invalid_payload" }, { status: 422 });
  const { inquiryId } = await context.params;
  try {
    const quotation = createQuotationRevision({ ...(payload as Record<string, unknown>), inquiryId, actorSession: session });
    return NextResponse.json({ quotation }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "quotation_creation_failed";
    const status = code === "forbidden" ? 403 : code === "inquiry_not_found" ? 404 : code.startsWith("invalid_") ? 422 : 409;
    return NextResponse.json({ error: code }, { status });
  }
}
