import test from "node:test";
import assert from "node:assert/strict";
import { buildCatalogReview } from "./catalog-review.mjs";

const draft = {
  schemaVersion: "1.0.0",
  importStatus: "draft_requires_commercial_review",
  currencyStatus: "unconfirmed",
  source: { extractedAt: "2026-12-24" },
  products: [{
    code: "A1",
    nameFa: "محصول آزمایشی",
    brand: "Brand",
    sizes: ["M", "L"],
    publishedPrice: { M: 123000 },
    leadTimeNote: "تولید در ۱۰ روز",
    stockStatus: "unknown",
    sourcePost: "https://t.me/example/1",
    sourceDate: "2025-01-01",
  }],
};
const manifest = {
  schemaVersion: "1.0.0",
  source: { binaryMirrorStatus: "partial" },
  items: [{
    code: "A1",
    localAssets: [{ path: "/media/products/a1.jpg", sha256: "a".repeat(64) }],
  }],
};

test("catalogue review keeps unapproved source facts unpublished and strips price and lead-time fields", () => {
  const review = buildCatalogReview(draft, manifest);
  assert.equal(review.report.publishable, false);
  assert.equal(review.products.length, 1);
  assert.equal(review.products[0].code, "A1");
  assert.equal(review.products[0].stockStatus, "unknown");
  assert.equal(review.products[0].mediaCount, 1);
  assert.ok(review.products[0].issueCodes.includes("source_data_stale"));
  assert.ok(review.globalIssues.some((item) => item.code === "import_not_approved"));
  assert.ok(review.globalIssues.some((item) => item.code === "currency_unconfirmed"));
  assert.equal("publishedPrice" in review.products[0], false);
  assert.equal("leadTimeNote" in review.products[0], false);
});

test("catalogue review groups validation findings by source product code", () => {
  const invalidDraft = structuredClone(draft);
  invalidDraft.products.push({ ...invalidDraft.products[0], code: "A2", sourcePost: "" });
  const review = buildCatalogReview(invalidDraft, manifest);
  const a2 = review.products.find((item) => item.code === "A2");
  assert.ok(a2.issueCodes.includes("source_post_missing"));
  assert.equal(review.globalIssues.some((item) => item.code === "source_post_missing"), false);
});

test("catalogue review does not promote source stock states into current availability", () => {
  const review = buildCatalogReview(draft, manifest);
  assert.equal(review.products[0].stockStatus, "unknown");
  assert.equal(review.products[0].sellable, false);
});
