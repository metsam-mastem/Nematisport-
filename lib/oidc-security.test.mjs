import test from "node:test";
import assert from "node:assert/strict";
import { safeReturnPath, validateOidcIssuer, validateOidcRedirectUri } from "./oidc-security.mjs";

test("accepts safe internal return paths", () => {
  assert.equal(safeReturnPath("/account?tab=orders#recent"), "/account?tab=orders#recent");
  assert.equal(safeReturnPath("/"), "/");
});

test("rejects absolute, protocol-relative, backslash and control-character return paths", () => {
  for (const value of [
    "https://evil.example/path",
    "//evil.example/path",
    "/\\evil.example/path",
    "/%5cevil.example/path",
    "/%00",
    "/account\u0000",
    "javascript:alert(1)",
    "x".repeat(501),
  ]) assert.equal(safeReturnPath(value), "/account", String(value));
  assert.equal(safeReturnPath(null), "/account");
});

test("requires a fixed callback path without query, fragment or credentials", () => {
  assert.equal(validateOidcRedirectUri("https://shop.example/api/auth/callback", { production: true }), "https://shop.example/api/auth/callback");
  for (const value of [
    "http://shop.example/api/auth/callback",
    "https://user:pass@shop.example/api/auth/callback",
    "https://shop.example/api/auth/callback?next=/admin",
    "https://shop.example/api/auth/callback#fragment",
    "https://shop.example/api/auth/other",
  ]) assert.throws(() => validateOidcRedirectUri(value, { production: true }));
});

test("allows only loopback HTTP issuer in development", () => {
  assert.equal(validateOidcIssuer("http://127.0.0.1:8080/issuer", { production: false }).hostname, "127.0.0.1");
  assert.throws(() => validateOidcIssuer("http://issuer.example", { production: false }));
  assert.throws(() => validateOidcIssuer("http://localhost:8080", { production: true }));
});

test("rejects issuer credentials, query and fragment", () => {
  for (const value of [
    "https://user:pass@issuer.example",
    "https://issuer.example?tenant=1",
    "https://issuer.example#fragment",
  ]) assert.throws(() => validateOidcIssuer(value, { production: true }));
});
