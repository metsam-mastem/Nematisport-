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

async function db(path: string, init: RequestInit = {}) {
  const c = config();
  return fetch(`${c.url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, "Content-Type": "application/json", ...(init.headers || {}) },
    cache: "no-store",
  });
}

export async function GET(request: NextRequest) {
  const parsed = parseZarinpalCallback(request.url);
  const c = config();
  if (!parsed.valid) return NextResponse.redirect(`${c.baseUrl}/payment/result?status=invalid`);
  const lookup = await db(`payment_transactions?authority=eq.${encodeURIComponent(parsed.authority)}&provider=eq.zarinpal&select=id,order_id,amount_toman,status`);
  if (!lookup.ok) return NextResponse.redirect(`${c.baseUrl}/payment/result?status=error`);
  const payment = (await lookup.json())[0];
  if (!payment) return NextResponse.redirect(`${c.baseUrl}/payment/result?status=not_found`);
  if (payment.status === "paid") return NextResponse.redirect(`${c.baseUrl}/payment/result?status=success`);
  if (!parsed.paidCandidate) {
    await db(`payment_transactions?id=eq.${payment.id}`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) });
    return NextResponse.redirect(`${c.baseUrl}/payment/result?status=cancelled`);
  }

  try {
    const endpoints = zarinpalEndpoints(process.env.ZARINPAL_SANDBOX === "true");
    const verifyPayload = buildZarinpalVerify({ merchantId: c.merchantId, amountToman: payment.amount_toman, authority: parsed.authority });
    const response = await fetch(endpoints.verify, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(verifyPayload),
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok || result?.data?.code !== 100) {
      await db(`payment_transactions?id=eq.${payment.id}`, { method: "PATCH", body: JSON.stringify({ status: "failed", gateway_response: { verify_code: result?.data?.code ?? null } }) });
      return NextResponse.redirect(`${c.baseUrl}/payment/result?status=failed`);
    }
    const paymentUpdate = await db(`payment_transactions?id=eq.${payment.id}&status=eq.pending`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status: "paid", provider_reference: String(result.data.ref_id), verified_at: new Date().toISOString(), gateway_response: { verify_code: 100 } }),
    });
    if (!paymentUpdate.ok) return NextResponse.redirect(`${c.baseUrl}/payment/result?status=error`);
    await db(`commerce_orders?id=eq.${payment.order_id}&status=eq.pending_payment`, {
      method: "PATCH",
      body: JSON.stringify({ status: "paid", updated_at: new Date().toISOString() }),
    });
    return NextResponse.redirect(`${c.baseUrl}/payment/result?status=success`);
  } catch {
    return NextResponse.redirect(`${c.baseUrl}/payment/result?status=error`);
  }
}
