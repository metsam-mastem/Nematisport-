import { NextResponse } from "next/server";
import { createCommerceOrder, consumeRateLimit } from "@/lib/local-db.mjs";

export const runtime = "nodejs";

type CheckoutInput = {
  customerName?: unknown;
  phone?: unknown;
  email?: unknown;
  address?: unknown;
  notes?: unknown;
  items?: unknown;
  idempotencyKey?: unknown;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  const clientKey = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip") || "local-device";
  try {
    if (!consumeRateLimit("checkout", clientKey, 5, 15 * 60 * 1000)) {
      return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429 });
    }
  } catch {
    return NextResponse.json({ error: "local_storage_unavailable" }, { status: 503 });
  }

  let input: CheckoutInput;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return NextResponse.json({ error: "invalid_checkout_input" }, { status: 422 });
  }
  const name = typeof input.customerName === "string" ? input.customerName.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const address = typeof input.address === "string" ? input.address.trim() : "";
  const notes = typeof input.notes === "string" ? input.notes.trim() : "";
  const items = input.items;

  if (
    name.length < 2 || name.length > 120 ||
    phone.length < 8 || phone.length > 24 ||
    (input.email != null && (typeof input.email !== "string" || email.length > 254 || !EMAIL_PATTERN.test(email))) ||
    (input.address != null && (typeof input.address !== "string" || address.length > 1000)) ||
    (input.notes != null && (typeof input.notes !== "string" || notes.length > 2000)) ||
    typeof input.idempotencyKey !== "string" || !UUID_PATTERN.test(input.idempotencyKey) ||
    !Array.isArray(items) || items.length < 1 || items.length > 30 ||
    items.some((item) => !item || typeof item !== "object" ||
      typeof item.variantId !== "string" || !UUID_PATTERN.test(item.variantId) ||
      !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000)
  ) {
    return NextResponse.json({ error: "invalid_checkout_input" }, { status: 422 });
  }

  try {
    const order = createCommerceOrder({
      customerName: name,
      phone,
      email: email || undefined,
      address: address || undefined,
      notes: notes || undefined,
      idempotencyKey: input.idempotencyKey,
      items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
    });
    return NextResponse.json({ order }, { status: order.reused ? 200 : 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "order_creation_failed";
    const known = ["variant_unavailable", "insufficient_stock", "order_total_overflow"].includes(code);
    return NextResponse.json({ error: known ? code : "order_creation_failed" }, { status: known ? 409 : 503 });
  }
}
