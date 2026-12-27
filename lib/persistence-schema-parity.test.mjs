import assert from "node:assert/strict";
import test from "node:test";
import { compareSchemaInventories } from "./persistence-schema-parity.mjs";

const source = {
  tables: [{
    name: "products",
    columns: [{ name: "id" }, { name: "slug" }],
    foreignKeys: [],
    indexes: [{ name: "products_status_idx", columns: ["status"], unique: false }]
  }]
};

test("accepts an exact schema match", () => {
  const result = compareSchemaInventories(source, structuredClone(source));
  assert.equal(result.compatible, true);
  assert.deepEqual(result.differences, []);
});

test("reports missing source columns, tables, and indexes", () => {
  const target = { tables: [{ name: "products", columns: [{ name: "id" }], foreignKeys: [], indexes: [] }] };
  const result = compareSchemaInventories(source, target);
  assert.equal(result.compatible, false);
  assert.deepEqual(result.differences, [
    { type: "missing_column", table: "products", name: "slug" },
    { type: "missing_index", table: "products", name: "products_status_idx|status|false" }
  ]);
  const missingTable = compareSchemaInventories(source, { tables: [] });
  assert.deepEqual(missingTable.differences, [{ type: "missing_table", table: "products" }]);
});

test("allows only explicitly approved target-only columns", () => {
  const target = structuredClone(source);
  target.tables[0].columns.push({ name: "line_position" });
  const result = compareSchemaInventories(source, target, {
    allowedTargetOnlyColumns: ["products.line_position"]
  });
  assert.equal(result.compatible, true);
  assert.deepEqual(result.differences, []);
});

test("rejects unapproved target-only columns", () => {
  const target = structuredClone(source);
  target.tables[0].columns.push({ name: "unexpected" });
  const result = compareSchemaInventories(source, target);
  assert.equal(result.compatible, false);
  assert.deepEqual(result.differences, [
    { type: "unexpected_target_column", table: "products", name: "unexpected" }
  ]);
});

test("compares foreign-key delete actions and ordered index columns", () => {
  const left = structuredClone(source);
  const right = structuredClone(source);
  left.tables[0].foreignKeys = [{
    column: "product_id", referencedTable: "products", referencedColumn: "id", onDelete: "RESTRICT"
  }];
  right.tables[0].foreignKeys = [{
    column: "product_id", referencedTable: "products", referencedColumn: "id", onDelete: "SET NULL"
  }];
  right.tables[0].indexes[0].columns = ["other"];
  const result = compareSchemaInventories(left, right);
  assert.equal(result.compatible, false);
  assert.equal(result.differences.length, 4);
  assert.ok(result.differences.some((item) => item.type === "missing_foreign_key"));
  assert.ok(result.differences.some((item) => item.type === "unexpected_target_foreign_key"));
  assert.ok(result.differences.some((item) => item.type === "missing_index"));
  assert.ok(result.differences.some((item) => item.type === "unexpected_target_index"));
});

test("detects PostgreSQL type drift", () => {
  const target = structuredClone(source);
  target.tables[0].columns[0].type = "uuid";
  const expected = structuredClone(source);
  expected.tables[0].columns[0].type = "text";
  const result = compareSchemaInventories(expected, target);
  assert.deepEqual(result.differences, [{
    type: "column_type_mismatch",
    table: "products",
    name: "id",
    sourceType: "text",
    targetType: "uuid"
  }]);
});
