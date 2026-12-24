import { NextResponse } from "next/server";
import { validateOrderInquiry } from "@/lib/order-inquiry.mjs";
import { saveOrderInquiry, consumeRateLimit } from "@/lib/local-db.mjs";
import { readJsonBody } from "@/lib/read-json-body.mjs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
    }
  }

  // Count every accepted-origin attempt before parsing to bound abusive work.
  // Forwarded IP headers are only trustworthy when the deployment proxy overwrites them.
  const clientKey = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip") || "local-device";
  try {
    if (!consumeRateLimit("order_inquiry", clientKey, 8, 15 * 60 * 1000)) {
      return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429 });
    }
  } catch {
    return NextResponse.json({ error: "local_storage_unavailable" }, { status: 503 });
  }

  let payload: unknown;
  try {
    payload = await readJsonBody(request);
  } catch (error) {
    const code = error instanceof Error ? error.message : "invalid_json";
    return NextResponse.json(
      { error: code === "request_too_large" ? code : "invalid_json" },
      { status: code === "request_too_large" ? 413 : 400 },
    );
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 422 });
  }
  const input = payload as Record<string, unknown>;
  if (typeof input.website === "string" && input.website.length > 0) {
    return NextResponse.json({ accepted: true }, { status: 202 });
  }

  const validated = validateOrderInquiry(input);
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 422 });

  try {
    const saved = saveOrderInquiry(validated.value);
    return NextResponse.json({ accepted: true, inquiryId: saved.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "local_storage_unavailable" }, { status: 503 });
  }
}
