import test from "node:test";
import assert from "node:assert/strict";
import { evaluateStudioBrief, serializeStudioBrief } from "./order-studio.mjs";

test("apparel brief reports missing technical inputs before submission", () => {
  const result = evaluateStudioBrief({
    type: "apparel_custom",
    quantity: 24,
    fields: { garment: "Combat shorts", fabric: "", sizes: "S/M/L", colors: "", artwork: "Pending" },
  });
  assert.equal(result.status, "needs_details");
  assert.deepEqual(result.missing, ["fabric", "colors"]);
  assert.equal(result.completeness, 60);
});

test("print brief evaluates print-specific dimensions and substrate", () => {
  const result = evaluateStudioBrief({
    type: "print_job",
    quantity: 100,
    fields: { category: "Banner", width: "200", height: "100", substrate: "PVC", finish: "Eyelets", artwork: "Ready" },
  });
  assert.equal(result.status, "ready_for_review");
  assert.deepEqual(result.missing, []);
  assert.equal(result.completeness, 100);
  assert.equal(result.printReadiness.state, "ready_for_preflight");
  assert.equal(result.printReadiness.productionApproved, false);
});

test("print brief keeps artwork-pending work out of preflight-ready state", () => {
  const result = evaluateStudioBrief({
    type: "print_job",
    quantity: 100,
    fields: { category: "Screen print", width: "25,5", height: "30", substrate: "Cotton jersey", finish: "Fold", artwork: "Need design" },
  });
  assert.equal(result.status, "ready_for_review");
  assert.equal(result.printReadiness.state, "artwork_pending");
  assert.equal(result.printReadiness.readyForPreflight, false);
  const laterArtwork = evaluateStudioBrief({
    type: "print_job", quantity: 100,
    fields: { category: "Screen print", width: "25", height: "30", substrate: "Cotton jersey", finish: "Fold", artwork: "Attached later" },
  });
  assert.equal(laterArtwork.printReadiness.state, "artwork_pending");
});

test("print brief rejects malformed dimensions even when the text fields are populated", () => {
  const result = evaluateStudioBrief({
    type: "print_job",
    quantity: 100,
    fields: { category: "Banner", width: "wide", height: "100", substrate: "PVC", finish: "Eyelets", artwork: "Ready" },
  });
  assert.equal(result.status, "ready_for_review");
  assert.equal(result.printReadiness.state, "invalid");
  assert.ok(result.printReadiness.issues.some((issue) => issue.code === "invalid_width"));
});

test("rejects unsupported types and invalid quantities", () => {
  assert.equal(evaluateStudioBrief({ type: "unknown", quantity: 2, fields: {} }).error, "invalid_type");
  for (const quantity of [0, -1, 1.5, 100001]) {
    assert.equal(evaluateStudioBrief({ type: "wholesale", quantity, fields: {} }).error, "invalid_quantity");
  }
});

test("serialized brief is bounded and contains no price or stock assertion", () => {
  const serialized = serializeStudioBrief({
    type: "apparel_custom",
    quantity: 20,
    fields: { garment: "Team jersey", fabric: "Polyester", sizes: "S-XL", colors: "Black", artwork: "Attached later" },
    consultation: "Need advice on fabric weight",
  });
  assert.ok(serialized.length <= 5000);
  assert.match(serialized, /Team jersey/);
  assert.match(serialized, /Need advice on fabric weight/);
  assert.doesNotMatch(serialized, /price confirmed|stock available|payment received/i);
});

test("serialized print enquiry includes the distinct prepress readiness state", () => {
  const serialized = serializeStudioBrief({
    type: "print_job",
    quantity: 10,
    fields: { category: "DTF", width: "30", height: "40", substrate: "Polyester", finish: "Cut", artwork: "Pending" },
  });
  assert.match(serialized, /وضعیت آماده‌سازی چاپ: artwork_pending/);
});
