import test from "node:test";
import assert from "node:assert/strict";
import { buildZarinpalRequest, buildZarinpalVerify, parseZarinpalCallback, zarinpalEndpoints, zarinpalPaymentUrl } from "./zarinpal.mjs";

test("builds a Zarinpal v4 request with amount converted from Toman to Rial", () => {
  const request = buildZarinpalRequest({ merchantId: "merchant", amountToman: 125000, callbackUrl: "https://shop.example/api/payments/zarinpal/callback", description: "Order 1001", mobile: "09120000000" });
  assert.equal(request.amount, 1250000);
  assert.equal(Object.hasOwn(request, "currency"), false);
  assert.equal(request.metadata.mobile, "09120000000");
});

test("rejects unsafe amounts and non-HTTPS callback URLs", () => {
  assert.throws(() => buildZarinpalRequest({ merchantId: "m", amountToman: 0, callbackUrl: "https://shop.example/cb", description: "Order" }), /invalid_amount/);
  assert.throws(() => buildZarinpalRequest({ merchantId: "m", amountToman: 1000, callbackUrl: "http://shop.example/cb", description: "Order" }), /https_callback/);
});

test("builds verify payload from server-side amount and authority", () => {
  assert.deepEqual(buildZarinpalVerify({ merchantId: "m", amountToman: 12000, authority: "A1234567890123456789012345" }), { merchant_id: "m", amount: 120000, authority: "A1234567890123456789012345" });
  assert.throws(() => buildZarinpalVerify({ merchantId: "m", amountToman: 12000, authority: "bad" }), /invalid_authority/);
});

test("accepts only successful callback as a verification candidate", () => {
  assert.equal(parseZarinpalCallback("https://shop.example/cb?Authority=A1234567890123456789012345&Status=OK").paidCandidate, true);
  assert.equal(parseZarinpalCallback("https://shop.example/cb?Authority=A1234567890123456789012345&Status=NOK").paidCandidate, false);
});

test("uses distinct production and sandbox redirect hosts", () => {
  assert.match(zarinpalPaymentUrl("A1234567890123456789012345", true), /^https:\/\/sandbox\.zarinpal\.com/);
  assert.match(zarinpalPaymentUrl("A1234567890123456789012345", false), /^https:\/\/www\.zarinpal\.com/);
  assert.match(zarinpalEndpoints(true).request, /^https:\/\/sandbox\.zarinpal\.com/);
});
