import { NextResponse } from "next/server";
import { getCurrentIdentitySession } from "@/lib/identity-server";
import { getQuotation } from "@/lib/quotation-store.mjs";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ quotationId: string }> }) {
  const session = await getCurrentIdentitySession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { quotationId } = await context.params;
  try {
    return NextResponse.json({ quotation: getQuotation({ actorSession: session, quotationId }) });
  } catch (error) {
    const code = error instanceof Error ? error.message : "quotation_read_failed";
    return NextResponse.json({ error: code }, { status: code === "quotation_not_found" ? 404 : 403 });
  }
}
