import test from "node:test";
import assert from "node:assert/strict";
import { buildZarinpalRequest, buildZarinpalVerify, parseZarinpalCallback, zarinpalEndpoints, zarinpalPaymentUrl } from "./payments/zarinpal.mjs";

test("converts stored Toman to Rial for Zarinpal request", () => {
  const request = buildZarinpalRequest({ merchantId: "merchant", amountToman: 125000, callbackUrl: "https://shop.example/api/payments/zarinpal/callback", description: "Order 1001", mobile: "09120000000" });
  assert.equal(request.amount, 1250000);
  assert.equal("currency" in request, false);
  assert.equal(request.metadata.mobile, "09120000000");
});

test("rejects unsafe amounts and non-HTTPS callbacks", () => {
  assert.throws(() => buildZarinpalRequest({ merchantId: "m", amountToman: 0, callbackUrl: "https://shop.example/cb", description: "Order" }), /invalid_amount/);
  assert.throws(() => buildZarinpalRequest({ merchantId: "m", amountToman: 1000, callbackUrl: "http://shop.example/cb", description: "Order" }), /https_callback/);
});

test("verifies against the server-side amount and a valid authority", () => {
  assert.deepEqual(buildZarinpalVerify({ merchantId: "m", amountToman: 12000, authority: "A1234567890123456789012345" }), { merchant_id: "m", amount: 120000, authority: "A1234567890123456789012345" });
  assert.throws(() => buildZarinpalVerify({ merchantId: "m", amountToman: 12000, authority: "bad" }), /invalid_authority/);
});

test("treats callback success only as a candidate for server verification", () => {
  assert.equal(parseZarinpalCallback("https://shop.example/cb?Authority=A1234567890123456789012345&Status=OK").paidCandidate, true);
  assert.equal(parseZarinpalCallback("https://shop.example/cb?Authority=A1234567890123456789012345&Status=NOK").paidCandidate, false);
});

test("separates production and sandbox endpoints", () => {
  assert.match(zarinpalPaymentUrl("A1234567890123456789012345", true), /^https:\/\/sandbox\.zarinpal\.com/);
  assert.match(zarinpalPaymentUrl("A1234567890123456789012345", false), /^https:\/\/www\.zarinpal\.com/);
  assert.match(zarinpalEndpoints(true).request, /^https:\/\/sandbox\.zarinpal\.com/);
});
