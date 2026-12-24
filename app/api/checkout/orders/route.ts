import { NextResponse } from "next/server";

export const runtime = "nodejs";

type CheckoutInput = {
  customerName?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  items?: Array<{ variantId?: string; quantity?: number }>;
  idempotencyKey?: string;
};

export async function POST(request: Request) {
  const baseUrl = process.env.APP_BASE_URL;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: "checkout_configuration_incomplete" }, { status: 503 });
  }

  const origin = request.headers.get("origin");
  try {
    if (!origin || new URL(origin).origin !== new URL(baseUrl).origin) {
      return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  }

  const clientIp = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!clientIp) return NextResponse.json({ error: "client_ip_unavailable" }, { status: 503 });
  try {
    const rateResponse = await fetch(`${supabaseUrl.replace(/\\/$/, "")}/rest/v1/rpc/consume_commerce_rate_limit`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_scope: "order_create", p_ip: clientIp, p_limit: 5, p_window_seconds: 900 }),
      cache: "no-store",
    });
    if (!rateResponse.ok) return NextResponse.json({ error: "rate_limit_unavailable" }, { status: 503 });
    if (!(await rateResponse.json())) return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429 });
  } catch {
    return NextResponse.json({ error: "rate_limit_unavailable" }, { status: 503 });
  }

  let input: CheckoutInput;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }

  const name = input.customerName?.trim() || "";
  const phone = input.phone?.trim() || "";
  const items = input.items || [];
  if (name.length < 2 || name.length > 120 || phone.length < 8 || phone.length > 24 ||
      (input.email && input.email.length > 254) || (input.address && input.address.length > 1000) ||
      (input.notes && input.notes.length > 2000) || !/^[0-9a-f-]{36}$/i.test(input.idempotencyKey || "") || !Array.isArray(items) || items.length < 1 || items.length > 30 ||
      items.some((item) => !/^[0-9a-f-]{36}$/i.test(item.variantId || "") || !Number.isInteger(item.quantity) || (item.quantity || 0) < 1 || (item.quantity || 0) > 1000)) {
    return NextResponse.json({ error: "invalid_checkout_input" }, { status: 422 });
  }

  try {
    const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/create_commerce_order`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_customer_name: name,
        p_phone: phone,
        p_email: input.email?.trim() || null,
        p_address: input.address?.trim() || null,
        p_notes: input.notes?.trim() || null,
        p_items: items.map((item) => ({ variant_id: item.variantId, quantity: item.quantity })),
        p_idempotency_key: input.idempotencyKey,
        p_shipping_toman: 0,
      }),
      cache: "no-store",
    });
    if (!response.ok) {
      const detail = await response.text();
      const error = detail.includes("insufficient_stock") ? "insufficient_stock" : detail.includes("variant_unavailable") ? "variant_unavailable" : "order_creation_failed";
      return NextResponse.json({ error }, { status: error === "order_creation_failed" ? 502 : 409 });
    }
    const order = await response.json();
    return NextResponse.json({ order }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "checkout_unavailable" }, { status: 502 });
  }
}
