import test from "node:test";
import assert from "node:assert/strict";
import { validateOrderInquiry } from "./order-inquiry.mjs";

const valid = {
  name: "مریم نعمتی",
  phone: "+989121234567",
  email: "customer@example.com",
  type: "apparel_custom",
  quantity: "25",
  details: "تولید ست ورزشی با لوگوی اختصاصی و پارچه تنفسی",
};

test("accepts a valid custom apparel enquiry and normalizes its fields", () => {
  const result = validateOrderInquiry(valid);
  assert.equal(result.ok, true);
  assert.equal(result.value.quantity, 25);
  assert.equal(result.value.inquiry_type, "apparel_custom");
});

test("rejects unsupported inquiry types", () => {
  const result = validateOrderInquiry({ ...valid, type: "refund" });
  assert.deepEqual(result, { ok: false, error: "invalid_type" });
});

test("rejects invalid phone numbers", () => {
  const result = validateOrderInquiry({ ...valid, phone: "call me" });
  assert.deepEqual(result, { ok: false, error: "invalid_phone" });
});

test("rejects quantities outside the supported range", () => {
  const result = validateOrderInquiry({ ...valid, quantity: "0" });
  assert.deepEqual(result, { ok: false, error: "invalid_quantity" });
});

test("rejects details that are too short", () => {
  const result = validateOrderInquiry({ ...valid, details: "چاپ" });
  assert.deepEqual(result, { ok: false, error: "invalid_details" });
});

test("rejects malformed email addresses", () => {
  const result = validateOrderInquiry({ ...valid, email: "not-an-email" });
  assert.deepEqual(result, { ok: false, error: "invalid_email" });
});
