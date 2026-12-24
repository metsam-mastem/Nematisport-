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

function toRial(amountToman) {
  if (!Number.isSafeInteger(amountToman) || amountToman < 100) throw new RangeError("invalid_amount_toman");
  const amountRial = amountToman * 10;
  if (!Number.isSafeInteger(amountRial)) throw new RangeError("amount_overflow");
  return amountRial;
}

export function buildZarinpalRequest({ merchantId, amountToman, callbackUrl, description, mobile, email }) {
  if (!merchantId || typeof merchantId !== "string") throw new TypeError("merchant_id_required");
  const amountRial = toRial(amountToman);
  const callback = new URL(callbackUrl);
  if (callback.protocol !== "https:" && callback.hostname !== "localhost") throw new TypeError("https_callback_required");
  if (!description || description.length > 500) throw new TypeError("invalid_description");
  const metadata = {};
  if (mobile) metadata.mobile = mobile;
  if (email) metadata.email = email;
  // Zarinpal v4 verify expects Rial. Keep Toman in the application and convert on both wire calls.
  return {
    merchant_id: merchantId,
    amount: amountRial,
    description,
    callback_url: callback.toString(),
    ...(Object.keys(metadata).length ? { metadata } : {}),
  };
}

export function buildZarinpalVerify({ merchantId, amountToman, authority }) {
  if (!merchantId) throw new TypeError("merchant_id_required");
  const amountRial = toRial(amountToman);
  if (typeof authority !== "string" || !/^A[0-9A-Za-z]{20,40}$/.test(authority)) throw new TypeError("invalid_authority");
  return { merchant_id: merchantId, amount: amountRial, authority };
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
