import { NextResponse } from "next/server";
import { validateOrderInquiry } from "@/lib/order-inquiry.mjs";
import { saveOrderInquiry, consumeRateLimit } from "@/lib/local-db.mjs";
import { readJsonBody } from "@/lib/read-json-body.mjs";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";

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
  // Do not derive identity from caller-controlled forwarding headers.
  // Shared bucket is interim until the hosting proxy contract is verified.
  const clientKey = "single-instance";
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
    const unsupportedType = code === "unsupported_media_type";
    const tooLarge = code === "request_too_large";
    return NextResponse.json(
      { error: unsupportedType ? code : tooLarge ? code : "invalid_json" },
      { status: unsupportedType ? 415 : tooLarge ? 413 : 400 },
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
  if (!validated.ok || !validated.value) return NextResponse.json({ error: validated.error ?? "invalid_inquiry" }, { status: 422 });
  const session=await getCurrentIdentitySession();
  if(session&&!authorizeAccess(session,"inquiries:create:self",{ownerId:session.sub}))return NextResponse.json({error:"forbidden"},{status:403});

  try {
    const saved = saveOrderInquiry(validated.value,undefined,session?.sub??null);
    return NextResponse.json({ accepted: true, inquiryId: saved.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "local_storage_unavailable" }, { status: 503 });
  }
}
