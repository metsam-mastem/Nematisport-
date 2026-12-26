import test from "node:test";
import assert from "node:assert/strict";
import { safeReturnPath } from "./oidc-security.mjs";

test("keeps safe same-origin return paths", () => {
  assert.equal(safeReturnPath("/account?tab=orders#recent"), "/account?tab=orders#recent");
  assert.equal(safeReturnPath("/"), "/");
});

test("rejects absolute, protocol-relative, backslash and control-character return paths", () => {
  for (const value of [
    "https://evil.example/path",
    "//evil.example/path",
    "/\\evil.example/path",
    "/%5cevil.example/path",
    "/account\u0000",
    "javascript:alert(1)",
    "x".repeat(501),
  ]) assert.equal(safeReturnPath(value), "/account", String(value));
  assert.equal(safeReturnPath(null), "/account");
});
