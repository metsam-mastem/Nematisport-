import test from "node:test";
import assert from "node:assert/strict";
import { safeReturnPath } from "./oidc-security.mjs";
import { getOidcConfiguration, getOidcRedirectUri } from "./oidc-client.ts";

test("keeps safe same-origin return paths", () => {
  assert.equal(safeReturnPath("/account?tab=orders#recent"), "/account?tab=orders#recent");
  assert.equal(safeReturnPath("/"), "/");
});

test("rejects absolute, protocol-relative, backslash and control-character return paths", () => {
  for (const value of [
    "https://evil.example/path",
    "//evil.example/path",
    "/\\\\evil.example/path",
    "/%5cevil.example/path",
    "/account\u0000",
    "javascript:alert(1)",
    "x".repeat(501),
  ]) assert.equal(safeReturnPath(value), "/account", value);
  assert.equal(safeReturnPath(null), "/account");
});

test("requires a fixed callback path without query, fragment or credentials", () => {
  const keys = ["NEMATI_OIDC_REDIRECT_URI", "NODE_ENV"];
  const before = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    process.env.NODE_ENV = "production";
    process.env.NEMATI_OIDC_REDIRECT_URI = "https://shop.example/api/auth/callback";
    assert.equal(getOidcRedirectUri(), "https://shop.example/api/auth/callback");
    for (const value of [
      "http://shop.example/api/auth/callback",
      "https://user:pass@shop.example/api/auth/callback",
      "https://shop.example/api/auth/callback?next=/admin",
      "https://shop.example/api/auth/callback#fragment",
      "https://shop.example/api/auth/other",
    ]) {
      process.env.NEMATI_OIDC_REDIRECT_URI = value;
      assert.throws(() => getOidcRedirectUri());
    }
  } finally {
    for (const key of keys) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  }
});

test("rejects non-HTTPS production issuers before discovery", async () => {
  const keys = ["NEMATI_OIDC_ISSUER", "NEMATI_OIDC_CLIENT_ID", "NODE_ENV"];
  const before = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    process.env.NODE_ENV = "production";
    process.env.NEMATI_OIDC_ISSUER = "http://issuer.example";
    process.env.NEMATI_OIDC_CLIENT_ID = "nematisport-web";
    await assert.rejects(() => getOidcConfiguration(), /oidc_issuer_https_required/);
  } finally {
    for (const key of keys) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  }
});
