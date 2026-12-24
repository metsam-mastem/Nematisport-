import { NextResponse } from "next/server";
import { buildZarinpalRequest, zarinpalEndpoints, zarinpalPaymentUrl } from "@/lib/payments/zarinpal.mjs";

export const runtime = "nodejs";

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const merchantId = process.env.ZARINPAL_MERCHANT_ID;
  const baseUrl = process.env.APP_BASE_URL;
  if (!url || !key || !merchantId || !baseUrl) throw new Error("payment_configuration_incomplete");
  return { url: url.replace(/\/$/, ""), key, merchantId, baseUrl: baseUrl.replace(/\/$/, "") };
}

async function db(path: string, init: RequestInit = {}) {
  const c = config();
  return fetch(`${c.url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, "Content-Type": "application/json", ...(init.headers || {}) },
    cache: "no-store",
  });
}

async function cancelOrder(orderId: string, paymentId?: string) {
  return db("rpc/cancel_commerce_order", {
    method: "POST",
    body: JSON.stringify({ p_order_id: orderId, p_payment_id: paymentId || null }),
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  const input = body as { orderId?: string; idempotencyKey?: string } | null;
  if (!input || !/^[0-9a-f-]{36}$/i.test(input.orderId || "") || !/^[0-9a-f-]{36}$/i.test(input.idempotencyKey || "")) {
    return NextResponse.json({ error: "invalid_checkout_reference" }, { status: 422 });
  }

  try {
    const c = config();
    const clientIp = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (!clientIp) return NextResponse.json({ error: "client_ip_unavailable" }, { status: 503 });
    const rateResponse = await db("rpc/consume_commerce_rate_limit", {
      method: "POST",
      body: JSON.stringify({ p_scope: "payment_request", p_ip: clientIp, p_limit: 10, p_window_seconds: 900 }),
    });
    if (!rateResponse.ok) return NextResponse.json({ error: "rate_limit_unavailable" }, { status: 503 });
    if (!(await rateResponse.json())) return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429 });
    const orderResponse = await db(`commerce_orders?id=eq.${input.orderId}&select=id,order_number,total_toman,status,customer_name,phone,email`);
    if (!orderResponse.ok) return NextResponse.json({ error: "order_lookup_failed" }, { status: 502 });
    const order = (await orderResponse.json())[0];
    const amountToman = Number(order?.total_toman);
    if (!order || order.status !== "pending_payment" || !Number.isSafeInteger(amountToman) || amountToman < 1000) {
      return NextResponse.json({ error: "order_not_payable" }, { status: 409 });
    }

    const existingResponse = await db(`payment_transactions?idempotency_key=eq.${input.idempotencyKey}&select=id,order_id,authority,status`);
    if (!existingResponse.ok) return NextResponse.json({ error: "payment_lookup_failed" }, { status: 502 });
    const existing = (await existingResponse.json())[0];
    if (existing) {
      if (existing.order_id !== order.id) return NextResponse.json({ error: "idempotency_conflict" }, { status: 409 });
      if (existing.authority && existing.status === "pending") {
        return NextResponse.json({ paymentUrl: zarinpalPaymentUrl(existing.authority, process.env.ZARINPAL_SANDBOX === "true") });
      }
      return NextResponse.json({ error: "payment_attempt_already_processed" }, { status: 409 });
    }

    const insertResponse = await db("payment_transactions", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ order_id: order.id, provider: "zarinpal", amount_toman: amountToman, status: "initiated", idempotency_key: input.idempotencyKey }),
    });
    if (!insertResponse.ok) return NextResponse.json({ error: "payment_record_create_failed" }, { status: 502 });
    const payment = (await insertResponse.json())[0];

    const sandbox = process.env.ZARINPAL_SANDBOX === "true";
    const payload = buildZarinpalRequest({
      merchantId: c.merchantId,
      amountToman,
      callbackUrl: `${c.baseUrl}/api/payments/zarinpal/callback`,
      description: `Nematisport order ${order.order_number}`,
      mobile: order.phone,
      email: order.email || undefined,
    });
    const gatewayResponse = await fetch(zarinpalEndpoints(sandbox).request, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const result = await gatewayResponse.json().catch(() => null);
    const authority = result?.data?.authority;
    if (!gatewayResponse.ok || result?.data?.code !== 100 || !authority) {
      await db(`payment_transactions?id=eq.${payment.id}`, { method: "PATCH", body: JSON.stringify({ status: "failed", gateway_response: { code: result?.data?.code ?? null } }) });
      await cancelOrder(order.id, payment.id);
      return NextResponse.json({ error: "gateway_request_failed" }, { status: 502 });
    }
    const updateResponse = await db(`payment_transactions?id=eq.${payment.id}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ authority, status: "pending", gateway_response: { request_code: result.data.code } }),
    });
    if (!updateResponse.ok) {
      await cancelOrder(order.id, payment.id);
      return NextResponse.json({ error: "payment_state_update_failed" }, { status: 502 });
    }
    return NextResponse.json({ paymentUrl: zarinpalPaymentUrl(authority, sandbox) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "payment_configuration_error";
    return NextResponse.json({ error: message === "payment_configuration_incomplete" ? message : "payment_initialization_failed" }, { status: message === "payment_configuration_incomplete" ? 503 : 502 });
  }
}
