import { NextResponse } from "next/server";
import { getCurrentIdentitySession } from "@/lib/identity-server";
import { getQuotation } from "@/lib/quotation-store.mjs";

export const runtime = "nodejs";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(_request: Request, context: { params: Promise<{ quotationId: string }> }) {
  const session = await getCurrentIdentitySession();
  if (!session) return json({ error: "unauthorized" }, 401);
  const { quotationId } = await context.params;
  try {
    return json({ quotation: getQuotation({ actorSession: session, quotationId }) });
  } catch (error) {
    const code = error instanceof Error ? error.message : "quotation_read_failed";
    return json({ error: code }, code === "quotation_not_found" ? 404 : 403);
  }
}
