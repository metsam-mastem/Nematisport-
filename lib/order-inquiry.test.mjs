import test from "node:test";
import assert from "node:assert/strict";
import { validateOrderInquiry } from "./order-inquiry.mjs";

const valid = {
  name: "Test Customer",
  phone: "+49 123456789",
  email: "customer@example.com",
  type: "apparel_custom",
  quantity: 12,
  details: "Custom sportswear inquiry with size and print requirements.",
};

test("accepts a valid apparel inquiry and normalizes its fields", () => {
  const result = validateOrderInquiry(valid);
  assert.equal(result.ok, true);
  assert.equal(result.value.customer_name, "Test Customer");
  assert.equal(result.value.inquiry_type, "apparel_custom");
  assert.equal(result.value.quantity, 12);
});

test("rejects arrays, null, and primitive payloads", () => {
  for (const payload of [null, [], "payload", 42]) {
    assert.deepEqual(validateOrderInquiry(payload), { ok: false, error: "invalid_payload" });
  }
});

test("rejects unsupported inquiry types and invalid quantities", () => {
  assert.equal(validateOrderInquiry({ ...valid, type: "unknown" }).error, "invalid_type");
  for (const quantity of [0, -1, 1.5, 100001, "not-a-number"]) {
    assert.equal(validateOrderInquiry({ ...valid, quantity }).error, "invalid_quantity");
  }
});

test("rejects malformed customer fields", () => {
  assert.equal(validateOrderInquiry({ ...valid, name: "x" }).error, "invalid_name");
  assert.equal(validateOrderInquiry({ ...valid, phone: "abc" }).error, "invalid_phone");
  assert.equal(validateOrderInquiry({ ...valid, email: "not-an-email" }).error, "invalid_email");
  assert.equal(validateOrderInquiry({ ...valid, details: "short" }).error, "invalid_details");
  assert.equal(validateOrderInquiry({ ...valid, details: "x".repeat(5001) }).error, "invalid_details");
});
