import { NextResponse } from "next/server";
import { createCartCheckoutRequest, consumeRateLimit } from "@/lib/local-db.mjs";
import { readJsonBody } from "@/lib/read-json-body.mjs";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";

export const runtime = "nodejs";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ItemInput = { variantId?: unknown; quantity?: unknown };
type Input = {
  customerName?: unknown; phone?: unknown; email?: unknown; address?: unknown;
  notes?: unknown; items?: unknown; idempotencyKey?: unknown; website?: unknown;
};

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

  // Do not derive identity from caller-controlled forwarding headers.
  // Shared bucket is interim until the hosting proxy contract is verified.
  const clientKey = "single-instance";
  try {
    if (!consumeRateLimit("cart_checkout_request", clientKey, 5, 15 * 60 * 1000)) {
      return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429 });
    }
  } catch {
    return NextResponse.json({ error: "local_storage_unavailable" }, { status: 503 });
  }

  let input: Input;
  try {
    input = await readJsonBody(request) as Input;
  } catch (error) {
    const code = error instanceof Error ? error.message : "invalid_json";
    const unsupportedType = code === "unsupported_media_type";
    const tooLarge = code === "request_too_large";
    return NextResponse.json(
      { error: unsupportedType ? code : tooLarge ? code : "invalid_json" },
      { status: unsupportedType ? 415 : tooLarge ? 413 : 400 },
    );
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return NextResponse.json({ error: "invalid_checkout_input" }, { status: 422 });
  }
  if (typeof input.website === "string" && input.website.length > 0) {
    return NextResponse.json({ accepted: true }, { status: 202 });
  }

  const name = typeof input.customerName === "string" ? input.customerName.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const address = typeof input.address === "string" ? input.address.trim() : "";
  const notes = typeof input.notes === "string" ? input.notes.trim() : "";
  const items = input.items as ItemInput[] | undefined;

  if (
    name.length < 2 || name.length > 120 ||
    phone.length < 8 || phone.length > 24 ||
    (input.email != null && (typeof input.email !== "string" || email.length > 254 || !EMAIL.test(email))) ||
    (input.address != null && (typeof input.address !== "string" || address.length > 1000)) ||
    (input.notes != null && (typeof input.notes !== "string" || notes.length > 2000)) ||
    typeof input.idempotencyKey !== "string" || !UUID.test(input.idempotencyKey) ||
    !Array.isArray(items) || items.length < 1 || items.length > 30 ||
    items.some((item) => !item || typeof item !== "object" ||
      typeof item.variantId !== "string" || !UUID.test(item.variantId) ||
      !Number.isInteger(item.quantity) || Number(item.quantity) < 1 || Number(item.quantity) > 1000)
  ) {
    return NextResponse.json({ error: "invalid_checkout_input" }, { status: 422 });
  }

  const session=await getCurrentIdentitySession();
  if(session&&!authorizeAccess(session,"orders:create"))return NextResponse.json({error:"forbidden"},{status:403});
  try {
    const result = createCartCheckoutRequest({
      customerName: name, phone, email: email || undefined,
      address: address || undefined, notes: notes || undefined,
      idempotencyKey: input.idempotencyKey,
      items: items.map((item) => ({ variantId: item.variantId as string, quantity: Number(item.quantity) })),
    },undefined,session?.sub??null);
    return NextResponse.json({ request: result }, { status: result.reused ? 200 : 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "checkout_request_failed";
    const known = ["variant_unavailable", "insufficient_stock", "order_total_overflow", "invalid_checkout_input", "idempotency_key_payload_mismatch", "idempotency_key_payload_unverifiable"].includes(code);
    const status = code === "invalid_checkout_input" ? 422 : known ? 409 : 503;
    return NextResponse.json({ error: known ? code : "checkout_request_failed" }, { status });
  }
}
