import test from "node:test";
import assert from "node:assert/strict";
import { evaluateCatalogApproval } from "./catalog-approval.mjs";

const NOW = "2026-12-27T12:00:00.000Z";
const validCandidate = () => ({
  source: {
    type: "supplier_feed",
    url: "https://supplier.example/products/jersey-01",
    capturedAt: "2026-12-27T10:00:00.000Z",
    sourceRecordId: "supplier-jersey-01"
  },
  product: {
    nameFa: "پیراهن ورزشی",
    brand: "Example Sport",
    category: "sportswear",
    variants: [{
      sku: "NS-JERSEY-BLK-L",
      size: "L",
      color: "black",
      price: { amountMinor: 1250000, currency: "IRR" },
      inventory: { quantity: 8, verifiedAt: "2026-12-27T11:00:00.000Z" },
      media: [{
        path: "/media/catalog/jersey-01.jpg",
        sha256: "a".repeat(64),
        rightsStatus: "licensed",
        rightsEvidenceRef: "contracts/media-license-2026-04.pdf"
      }]
    }]
  },
  approvals: [
    { stage: "commercial", status: "approved", actorId: "user-commercial", decidedAt: "2026-12-27T11:10:00.000Z" },
    { stage: "inventory", status: "approved", actorId: "user-warehouse", decidedAt: "2026-12-27T11:15:00.000Z" },
    { stage: "media_rights", status: "approved", actorId: "user-legal", decidedAt: "2026-12-27T11:20:00.000Z" },
    { stage: "catalog", status: "approved", actorId: "user-catalog", decidedAt: "2026-12-27T11:25:00.000Z" }
  ]
});

test("approves a complete candidate only when all independent gates have evidence", () => {
  const result = evaluateCatalogApproval(validCandidate(), { now: NOW });
  assert.equal(result.status, "approved");
  assert.equal(result.publishable, true);
  assert.deepEqual(result.missingApprovals, []);
  assert.deepEqual(result.issues, []);
});

test("keeps a structurally valid candidate pending when an approval is absent", () => {
  const candidate = validCandidate();
  candidate.approvals = candidate.approvals.filter((item) => item.stage !== "media_rights");
  const result = evaluateCatalogApproval(candidate, { now: NOW });
  assert.equal(result.status, "pending_approval");
  assert.equal(result.publishable, false);
  assert.deepEqual(result.missingApprovals, ["media_rights"]);
});

test("blocks a candidate when any required approval is rejected", () => {
  const candidate = validCandidate();
  candidate.approvals[1] = { ...candidate.approvals[1], status: "rejected" };
  const result = evaluateCatalogApproval(candidate, { now: NOW });
  assert.equal(result.status, "blocked");
  assert.equal(result.publishable, false);
  assert.ok(result.issues.some((item) => item.code === "approval_rejected"));
});

test("blocks duplicate or malformed SKUs across variants", () => {
  const candidate = validCandidate();
  candidate.product.variants.push({ ...candidate.product.variants[0], size: "XL" });
  const result = evaluateCatalogApproval(candidate, { now: NOW });
  assert.equal(result.status, "blocked");
  assert.ok(result.issues.some((item) => item.code === "variant_sku_duplicate"));
});

test("blocks stale or missing inventory verification", () => {
  const candidate = validCandidate();
  candidate.product.variants[0].inventory.verifiedAt = "2026-12-25T10:00:00.000Z";
  const result = evaluateCatalogApproval(candidate, { now: NOW, inventoryMaxAgeHours: 24 });
  assert.equal(result.status, "blocked");
  assert.ok(result.issues.some((item) => item.code === "inventory_verification_stale"));
});

test("blocks price without an explicit ISO currency and positive integer amount", () => {
  const candidate = validCandidate();
  candidate.product.variants[0].price = { amountMinor: 0, currency: "TOMAN" };
  const result = evaluateCatalogApproval(candidate, { now: NOW });
  assert.equal(result.status, "blocked");
  assert.ok(result.issues.some((item) => item.code === "price_invalid"));
});

test("blocks media without a valid digest and rights evidence", () => {
  const candidate = validCandidate();
  candidate.product.variants[0].media[0] = {
    path: "/media/catalog/jersey-01.jpg",
    sha256: "not-a-hash",
    rightsStatus: "unknown"
  };
  const result = evaluateCatalogApproval(candidate, { now: NOW });
  assert.equal(result.status, "blocked");
  assert.ok(result.issues.some((item) => item.code === "media_digest_invalid"));
  assert.ok(result.issues.some((item) => item.code === "media_rights_unverified"));
});

test("does not accept future-dated approval decisions", () => {
  const candidate = validCandidate();
  candidate.approvals[0].decidedAt = "2026-12-28T00:00:00.000Z";
  const result = evaluateCatalogApproval(candidate, { now: NOW });
  assert.equal(result.status, "blocked");
  assert.ok(result.issues.some((item) => item.code === "approval_timestamp_invalid"));
});

test("does not treat source-post stock as verified inventory", () => {
  const candidate = validCandidate();
  candidate.product.variants[0].inventory = { sourceStatus: "in_stock" };
  const result = evaluateCatalogApproval(candidate, { now: NOW });
  assert.equal(result.status, "blocked");
  assert.ok(result.issues.some((item) => item.code === "inventory_verification_missing"));
});

test("rejects malformed candidate input without throwing", () => {
  const result = evaluateCatalogApproval(null, { now: NOW });
  assert.equal(result.status, "blocked");
  assert.equal(result.publishable, false);
  assert.ok(result.issues.length > 0);
});
