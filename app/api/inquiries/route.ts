import { NextResponse } from "next/server";
import { validateOrderInquiry } from "@/lib/order-inquiry.mjs";
import { saveOrderInquiry, consumeRateLimit } from "@/lib/local-db.mjs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let payload: unknown;
  try { payload = await request.json(); }
  catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }

  const input = payload as Record<string, unknown> | null;
  if (input && typeof input === "object" && input.website) {
    return NextResponse.json({ accepted: true }, { status: 202 });
  }
  const validated = validateOrderInquiry(input);
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 422 });

  try {
    const clientKey = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || request.headers.get("x-real-ip") || "local-device";
    if (!consumeRateLimit("order_inquiry", clientKey, 8, 15 * 60 * 1000)) {
      return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429 });
    }
    const saved = saveOrderInquiry(validated.value);
    return NextResponse.json({ accepted: true, inquiryId: saved.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "local_storage_unavailable" }, { status: 503 });
  }
}