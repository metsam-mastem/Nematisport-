import test from "node:test";
import assert from "node:assert/strict";
import { evaluatePrintJobBrief } from "./print-job-domain.mjs";

test("print brief reports missing technical inputs without claiming feasibility", () => {
  const result = evaluatePrintJobBrief({});
  assert.equal(result.state, "incomplete");
  assert.equal(result.readyForPreflight, false);
  assert.deepEqual(result.missingFields, [
    "process", "quantity", "substrate", "width", "height", "dimensionUnit", "colorProcess", "artworkStatus"
  ]);
});

test("complete print brief becomes ready for preflight, not production approval", () => {
  const result = evaluatePrintJobBrief({
    process: "dtf",
    quantity: 24,
    substrate: "polyester sportswear",
    width: 280,
    height: 360,
    dimensionUnit: "mm",
    colorProcess: "full_color",
    artworkStatus: "available",
    finishing: ["cut", "pack"],
    notes: "Front chest logo"
  });
  assert.equal(result.state, "ready_for_preflight");
  assert.equal(result.readyForPreflight, true);
  assert.equal(result.productionApproved, false);
  assert.equal(result.brief.quantity, 24);
  assert.deepEqual(result.brief.finishing, ["cut", "pack"]);
});

test("artwork pending keeps an otherwise complete brief out of preflight-ready state", () => {
  const result = evaluatePrintJobBrief({
    process: "screen",
    quantity: 100,
    substrate: "cotton jersey",
    width: 250,
    height: 300,
    dimensionUnit: "mm",
    colorProcess: "spot_color",
    artworkStatus: "pending"
  });
  assert.equal(result.state, "artwork_pending");
  assert.equal(result.readyForPreflight, false);
  assert.deepEqual(result.missingFields, []);
});

test("rejects invalid quantities, dimensions, units and enum values", () => {
  const result = evaluatePrintJobBrief({
    process: "magic_print",
    quantity: 0,
    substrate: "  ",
    width: -1,
    height: 0,
    dimensionUnit: "inch",
    colorProcess: "rainbow",
    artworkStatus: "maybe"
  });
  assert.equal(result.state, "invalid");
  assert.ok(result.issues.some((issue) => issue.code === "invalid_process"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid_quantity"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid_substrate"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid_width"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid_height"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid_dimension_unit"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid_color_process"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid_artwork_status"));
});

test("normalizes optional finishing and bounds free-text fields", () => {
  const result = evaluatePrintJobBrief({
    process: "digital",
    quantity: 1,
    substrate: "paper",
    width: 210,
    height: 297,
    dimensionUnit: "mm",
    colorProcess: "mono",
    artworkStatus: "not_required",
    finishing: ["fold", "", "fold", "laminate"],
    notes: "x".repeat(1500)
  });
  assert.deepEqual(result.brief.finishing, ["fold", "laminate"]);
  assert.equal(result.brief.notes.length, 1000);
  assert.equal(result.state, "ready_for_preflight");
});

test("malformed finishing and substrate values return validation issues instead of throwing", () => {
  const result = evaluatePrintJobBrief({
    process: "digital",
    quantity: 1,
    substrate: 42,
    width: 210,
    height: 297,
    dimensionUnit: "mm",
    colorProcess: "mono",
    artworkStatus: "not_required",
    finishing: ["fold", 7, null]
  });
  assert.equal(result.state, "invalid");
  assert.ok(result.issues.some((issue) => issue.code === "invalid_substrate"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid_finishing"));
  assert.deepEqual(result.brief.finishing, ["fold"]);
});
