import test from "node:test";
import assert from "node:assert/strict";
import { auditCatalogImport } from "./catalog-import-audit.mjs";

const validDraft = {
  importStatus: "approved",
  currencyStatus: "confirmed",
  source: { extractedAt: "2026-12-24" },
  products: [{
    code: "A1", nameFa: "محصول آزمایشی", brand: "Brand", sizes: ["M"],
    sourcePost: "https://example.com/post/1", sourceDate: "2026-12-01",
    stockStatus: "in_stock"
  }]
};
const validManifest = {
  source: { binaryMirrorStatus: "verified" },
  items: [{ code: "A1", localAssets: [{ path: "/media/products/a1.jpg", sha256: "a".repeat(64) }] }]
};

test("a complete approved record with verified media passes", () => {
  const report = auditCatalogImport(validDraft, validManifest);
  assert.equal(report.publishable, true);
  assert.deepEqual(report.counts, { error: 0, warning: 0 });
});

test("unapproved draft and unconfirmed price unit cannot be published", () => {
  const draft = structuredClone(validDraft);
  draft.importStatus = "draft_requires_commercial_review";
  draft.currencyStatus = "unconfirmed";
  draft.products[0].publishedPrice = { M: 1000 };
  const report = auditCatalogImport(draft, validManifest);
  assert.equal(report.publishable, false);
  assert.ok(report.issues.some((item) => item.code === "import_not_approved"));
  assert.ok(report.issues.some((item) => item.code === "price_unit_unconfirmed"));
});

test("duplicate product codes are errors", () => {
  const draft = structuredClone(validDraft);
  draft.products.push({ ...draft.products[0] });
  const report = auditCatalogImport(draft, validManifest);
  assert.ok(report.issues.some((item) => item.code === "duplicate_product_code" && item.severity === "error"));
});

test("missing and malformed media evidence is reported", () => {
  const manifest = structuredClone(validManifest);
  manifest.items[0].localAssets[0].sha256 = "bad";
  const report = auditCatalogImport(validDraft, manifest);
  assert.ok(report.issues.some((item) => item.code === "media_hash_invalid"));
});

test("stale source facts and ambiguous price groups are flagged", () => {
  const draft = structuredClone(validDraft);
  draft.products[0].sourceDate = "2025-01-01";
  draft.products[0].publishedPrice = { S_M_L_XL: 1000, XL2: 1100 };
  const report = auditCatalogImport(draft, validManifest);
  assert.ok(report.issues.some((item) => item.code === "source_data_stale"));
  assert.ok(report.issues.some((item) => item.code === "price_size_mapping_ambiguous"));
});

test("impossible calendar dates are rejected", () => {
  const draft = structuredClone(validDraft);
  draft.products[0].sourceDate = "2026-02-31";
  const report = auditCatalogImport(draft, validManifest);
  assert.ok(report.issues.some((item) => item.code === "source_date_invalid"));
});
