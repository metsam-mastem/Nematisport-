import test from "node:test";
import assert from "node:assert/strict";
import { executeStudioTool } from "./studio-tools.mjs";

const items = [
  { code: "35", nameFa: "شورت رزمی", brand: "Blegend", sizes: ["S", "M"], stockStatus: "out_of_stock", post: "https://t.me/nemati_sport/131", date: "2025-07-10" },
  { code: "36", nameFa: "شورت رزمی", brand: "Twins", sizes: ["M", "L"], stockStatus: "unknown", post: "https://t.me/nemati_sport/136", date: "2025-07-10" },
];

test("catalog lookup returns source-backed product facts and warns about stale stock", () => {
  const result = executeStudioTool("lookup_catalog_item", { code: "35" }, items);
  assert.equal(result.found, true);
  assert.equal(result.item.brand, "Blegend");
  assert.match(result.stockWarning, /current stock/i);
  assert.equal(result.item.sourcePost, "https://t.me/nemati_sport/131");
});

test("catalog lookup does not invent products for unknown codes", () => {
  assert.equal(executeStudioTool("lookup_catalog_item", { code: "999" }, items).found, false);
});

test("tool registry exposes only read-only business functions", () => {
  assert.ok(executeStudioTool("list_service_catalog", {}, items).services.length > 0);
  assert.ok(executeStudioTool("get_order_workflow", {}, items).steps.length > 0);
  assert.equal(executeStudioTool("delete_order", { id: "1" }, items).error, "tool_not_allowed");
});
