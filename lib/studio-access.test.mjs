import test from "node:test";
import assert from "node:assert/strict";
import { verifyStudioAccessCode, resolveStudioAccess } from "./studio-access.mjs";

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
