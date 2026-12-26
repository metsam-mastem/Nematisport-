import test from "node:test";
import assert from "node:assert/strict";
import { getDocumentLocale, shouldShowCartChrome } from "./route-surfaces.mjs";

test("Persian routes retain RTL document attributes", () => {
  assert.deepEqual(getDocumentLocale("/"), { lang: "fa-IR", dir: "rtl" });
  assert.deepEqual(getDocumentLocale("/products/42"), { lang: "fa-IR", dir: "rtl" });
});

test("English route tree uses LTR document attributes", () => {
  assert.deepEqual(getDocumentLocale("/en"), { lang: "en", dir: "ltr" });
  assert.deepEqual(getDocumentLocale("/en/products/42"), { lang: "en", dir: "ltr" });
});

test("cart chrome is hidden on identity and portal surfaces", () => {
  for (const path of ["/portal", "/account", "/account/orders", "/manager", "/admin/users", "/login", "/forbidden", "/en/account", "/en/manager"]) {
    assert.equal(shouldShowCartChrome(path), false, path);
  }
});

test("cart chrome remains visible on commerce surfaces", () => {
  for (const path of ["/", "/products/42", "/collections/teamwear", "/checkout", "/en", "/en/products/42", "/en/checkout"]) {
    assert.equal(shouldShowCartChrome(path), true, path);
  }
});

test("invalid paths fail closed for cart chrome", () => {
  assert.equal(shouldShowCartChrome(null), false);
  assert.equal(shouldShowCartChrome("account"), false);
});
