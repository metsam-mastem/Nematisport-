import { NextRequest, NextResponse } from "next/server";
import { buildZarinpalVerify, parseZarinpalCallback, zarinpalEndpoints } from "@/lib/payments/zarinpal.mjs";

export const runtime = "nodejs";

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const merchantId = process.env.ZARINPAL_MERCHANT_ID;
  const baseUrl = process.env.APP_BASE_URL;
  if (!url || !key || !merchantId || !baseUrl) throw new Error("payment_configuration_incomplete");
  return { url: url.replace(/\/$/, ""), key, merchantId, baseUrl: baseUrl.replace(/\/$/, "") };
}

async function db(c: ReturnType<typeof config>, path: string, init: RequestInit = {}) {
  return fetch(`${c.url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, "Content-Type": "application/json", ...(init.headers || {}) },
    cache: "no-store",
  });
}

async function cancelOrder(c: ReturnType<typeof config>, orderId: string, paymentId: string) {
  return db(c, "rpc/cancel_commerce_order", {
    method: "POST",
    body: JSON.stringify({ p_order_id: orderId, p_payment_id: paymentId }),
  });
}

export async function GET(request: NextRequest) {
  let c: ReturnType<typeof config>;
  try { c = config(); } catch {
    return NextResponse.json({ error: "payment_configuration_incomplete" }, { status: 503 });
  }

  const parsed = parseZarinpalCallback(request.url);
  if (!parsed.valid || !parsed.authority) return NextResponse.redirect(`${c.baseUrl}/payment/result?status=invalid`);

  try {
    const lookup = await db(c, `payment_transactions?authority=eq.${encodeURIComponent(parsed.authority)}&provider=eq.zarinpal&select=id,order_id,amount_toman,status`);
    if (!lookup.ok) return NextResponse.redirect(`${c.baseUrl}/payment/result?status=error`);
    const payment = (await lookup.json())[0];
    if (!payment) return NextResponse.redirect(`${c.baseUrl}/payment/result?status=not_found`);
    if (payment.status === "paid") return NextResponse.redirect(`${c.baseUrl}/payment/result?status=success`);
    if (payment.status !== "pending") return NextResponse.redirect(`${c.baseUrl}/payment/result?status=not_payable`);
    if (!parsed.paidCandidate) {
      await cancelOrder(c, payment.order_id, payment.id);
      return NextResponse.redirect(`${c.baseUrl}/payment/result?status=cancelled`);
    }

    const response = await fetch(zarinpalEndpoints(process.env.ZARINPAL_SANDBOX === "true").verify, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(buildZarinpalVerify({ merchantId: c.merchantId, amountToman: Number(payment.amount_toman), authority: parsed.authority })),
      cache: "no-store",
    });
    const result = await response.json().catch(() => null);

    // Transport or malformed responses are transient: keep the order and stock reservation pending.
    if (!response.ok || !result?.data || typeof result.data.code !== "number") {
      return NextResponse.redirect(`${c.baseUrl}/payment/result?status=error`);
    }
    if (![100, 101].includes(result.data.code) || !result.data.ref_id) {
      await cancelOrder(c, payment.order_id, payment.id);
      return NextResponse.redirect(`${c.baseUrl}/payment/result?status=failed`);
    }

    const settled = await db(c, "rpc/settle_zarinpal_payment", {
      method: "POST",
      body: JSON.stringify({ p_payment_id: payment.id, p_provider_reference: String(result.data.ref_id), p_verified_at: new Date().toISOString() }),
    });
    if (!settled.ok) return NextResponse.redirect(`${c.baseUrl}/payment/result?status=error`);
    const state = await settled.json();
    if (state === "paid" || state === "already_paid") return NextResponse.redirect(`${c.baseUrl}/payment/result?status=success`);
    return NextResponse.redirect(`${c.baseUrl}/payment/result?status=not_payable`);
  } catch {
    return NextResponse.redirect(`${c.baseUrl}/payment/result?status=error`);
  }
}
