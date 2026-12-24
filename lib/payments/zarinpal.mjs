const API_PRODUCTION = "https://payment.zarinpal.com/pg/v4/payment";
const API_SANDBOX = "https://sandbox.zarinpal.com/pg/v4/payment";

export function zarinpalEndpoints(sandbox = false) {
  const api = sandbox ? API_SANDBOX : API_PRODUCTION;
  const redirectBase = sandbox
    ? "https://sandbox.zarinpal.com/pg/StartPay/"
    : "https://www.zarinpal.com/pg/StartPay/";
  return {
    request: `${api}/request.json`,
    verify: `${api}/verify.json`,
    redirectBase,
  };
}

export function buildZarinpalRequest({ merchantId, amountToman, callbackUrl, description, mobile, email }) {
  if (!merchantId || typeof merchantId !== "string") throw new TypeError("merchant_id_required");
  if (!Number.isSafeInteger(amountToman) || amountToman < 1000) throw new RangeError("invalid_amount_toman");
  const callback = new URL(callbackUrl);
  if (callback.protocol !== "https:" && callback.hostname !== "localhost") throw new TypeError("https_callback_required");
  if (!description || description.length > 500) throw new TypeError("invalid_description");
  const metadata = {};
  if (mobile) metadata.mobile = mobile;
  if (email) metadata.email = email;
  return {
    merchant_id: merchantId,
    amount: amountToman,
    currency: "IRT",
    description,
    callback_url: callback.toString(),
    ...(Object.keys(metadata).length ? { metadata } : {}),
  };
}

export function buildZarinpalVerify({ merchantId, amountToman, authority }) {
  if (!merchantId) throw new TypeError("merchant_id_required");
  if (!Number.isSafeInteger(amountToman) || amountToman < 1000) throw new RangeError("invalid_amount_toman");
  if (typeof authority !== "string" || !/^A[0-9A-Za-z]{20,40}$/.test(authority)) throw new TypeError("invalid_authority");
  return { merchant_id: merchantId, amount: amountToman, authority };
}

export function parseZarinpalCallback(url) {
  const parsed = new URL(url);
  const authority = parsed.searchParams.get("Authority");
  const status = parsed.searchParams.get("Status");
  if (!authority || !/^A[0-9A-Za-z]{20,40}$/.test(authority)) return { valid: false, reason: "invalid_authority" };
  if (status !== "OK") return { valid: true, paidCandidate: false, authority };
  return { valid: true, paidCandidate: true, authority };
}

export function zarinpalPaymentUrl(authority, sandbox = false) {
  if (typeof authority !== "string" || !/^A[0-9A-Za-z]{20,40}$/.test(authority)) throw new TypeError("invalid_authority");
  return `${zarinpalEndpoints(sandbox).redirectBase}${encodeURIComponent(authority)}`;
}
