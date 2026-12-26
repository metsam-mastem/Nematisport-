import test from "node:test";
import assert from "node:assert/strict";
import { verifyStudioAccessCode, resolveStudioAccess } from "./studio-access.mjs";
import { readJsonBody } from "./read-json-body.mjs";

test("accepts only an exact configured studio access code", () => {
  assert.equal(verifyStudioAccessCode("local-secret", "local-secret"), true);
  assert.equal(verifyStudioAccessCode("local-secret", "wrong-secret"), false);
  assert.equal(verifyStudioAccessCode("local-secret", ""), false);
  assert.equal(verifyStudioAccessCode("", "anything"), false);
});

test("allows local development without a configured code", () => {
  assert.equal(resolveStudioAccess("", "", false), "allowed");
});

test("fails closed in production when the access code is not configured", () => {
  assert.equal(resolveStudioAccess("", "", true), "not_configured");
});

test("requires the exact configured code when access protection is enabled", () => {
  assert.equal(resolveStudioAccess("local-secret", "local-secret", true), "allowed");
  assert.equal(resolveStudioAccess("local-secret", "wrong-secret", true), "denied");
});


test("bounded JSON parser rejects non-JSON media types", async () => {
  const request = new Request("https://example.test/api", {
    method: "POST",
    headers: { "content-type": "text/plain" },
    body: "{}",
  });
  await assert.rejects(readJsonBody(request), { message: "unsupported_media_type" });
});

test("bounded JSON parser accepts valid JSON and structured JSON media types", async () => {
  const request = new Request("https://example.test/api", {
    method: "POST",
    headers: { "content-type": "application/problem+json; charset=utf-8" },
    body: JSON.stringify({ ok: true }),
  });
  assert.deepEqual(await readJsonBody(request), { ok: true });
});

test("bounded JSON parser rejects oversized and malformed bodies", async () => {
  const oversized = new Request("https://example.test/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ value: "123456789" }),
  });
  await assert.rejects(readJsonBody(oversized, 5), { message: "request_too_large" });

  const malformed = new Request("https://example.test/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });
  await assert.rejects(readJsonBody(malformed), { message: "invalid_json" });
});
