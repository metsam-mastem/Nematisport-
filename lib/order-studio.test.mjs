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
    fields: { category: "Banner", process: "digital", width: "200", height: "100", dimensionUnit: "cm", substrate: "PVC", colorProcess: "full_color", artworkStatus: "available", finish: "Eyelets" },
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
    fields: { category: "Screen print", process: "screen", width: "25,5", height: "30", dimensionUnit: "cm", substrate: "Cotton jersey", colorProcess: "spot_color", artworkStatus: "pending", finish: "Fold" },
  });
  assert.equal(result.status, "ready_for_review");
  assert.equal(result.printReadiness.state, "artwork_pending");
  assert.equal(result.printReadiness.readyForPreflight, false);
  const missingArtwork = evaluateStudioBrief({
    type: "print_job", quantity: 100,
    fields: { category: "Screen print", process: "screen", width: "25", height: "30", dimensionUnit: "cm", substrate: "Cotton jersey", colorProcess: "spot_color", artworkStatus: "missing", finish: "Fold" },
  });
  assert.equal(missingArtwork.printReadiness.state, "artwork_pending");
});

test("print brief rejects malformed dimensions even when the text fields are populated", () => {
  const result = evaluateStudioBrief({
    type: "print_job",
    quantity: 100,
    fields: { category: "Banner", process: "digital", width: "wide", height: "100", dimensionUnit: "cm", substrate: "PVC", colorProcess: "full_color", artworkStatus: "available", finish: "Eyelets" },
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
    fields: { category: "Logo on jersey", process: "dtf", width: "30", height: "40", dimensionUnit: "cm", substrate: "Polyester", colorProcess: "full_color", artworkStatus: "pending", finish: "Cut" },
  });
  assert.match(serialized, /وضعیت آماده‌سازی چاپ: artwork_pending/);
});
