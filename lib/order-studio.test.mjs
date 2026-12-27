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
