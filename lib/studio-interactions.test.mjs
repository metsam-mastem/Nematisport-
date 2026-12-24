import test from "node:test";
import assert from "node:assert/strict";
import { createStudioFunctionResult, createStudioUserInput } from "./studio-interactions.mjs";

test("user input uses the Interactions API text content shape", () => {
  assert.deepEqual(createStudioUserInput("hello"), {
    type: "user_input",
    content: [{ type: "text", text: "hello" }],
  });
});

test("function result uses structured JSON and preserves the matching call id", () => {
  const result = { found: true, item: { code: "35" } };
  assert.deepEqual(createStudioFunctionResult({
    callId: "call-123",
    name: "lookup_catalog_item",
    result,
  }), {
    type: "function_result",
    call_id: "call-123",
    name: "lookup_catalog_item",
    result,
  });
});

test("function result rejects missing correlation identifiers", () => {
  assert.throws(() => createStudioFunctionResult({
    callId: "",
    name: "lookup_catalog_item",
    result: {},
  }), /requires_call_id_and_name/);
});
