import test from "node:test";
import assert from "node:assert/strict";
import { verifyStudioAccessCode } from "./studio-access.mjs";

test("accepts only an exact configured studio access code", () => {
  assert.equal(verifyStudioAccessCode("local-secret", "local-secret"), true);
  assert.equal(verifyStudioAccessCode("local-secret", "wrong-secret"), false);
  assert.equal(verifyStudioAccessCode("local-secret", ""), false);
  assert.equal(verifyStudioAccessCode("", "anything"), false);
});
