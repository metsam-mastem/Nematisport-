import test from "node:test";
import assert from "node:assert/strict";
import { buildStudioPrompt, normalizeStudioRequest } from "./studio-context.mjs";

test("normalizes supported studio roles and output formats", () => {
  const result = normalizeStudioRequest({
    message: "برای یک محصول توضیح بنویس",
    role: "product",
    format: "product_copy",
  });
  assert.equal(result.ok, true);
  assert.equal(result.value.role, "product");
  assert.equal(result.value.format, "product_copy");
});

test("rejects unknown roles and oversized prompts", () => {
  assert.equal(normalizeStudioRequest({ message: "سلام", role: "root" }).error, "invalid_role");
  assert.equal(normalizeStudioRequest({ message: "x".repeat(12001) }).error, "message_too_long");
});

test("builds a business-specific prompt with factual capability constraints", () => {
  const prompt = buildStudioPrompt({
    role: "production",
    format: "technical_brief",
    message: "مشخصات سفارش ۱۰۰ دست لباس",
    history: [{ role: "user", text: "پارچه مدنظر چیست؟" }],
  });
  assert.match(prompt, /Nematisport/);
  assert.match(prompt, /outsourced/i);
  assert.match(prompt, /100/);
  assert.match(prompt, /Do not invent/);
});

test("extracts text from Gemini Interactions model output steps", () => {
  const { extractStudioOutput } = require("./studio-context.mjs");
  const result = extractStudioOutput({
    steps: [
      { type: "thought", content: [{ type: "text", text: "internal" }] },
      { type: "model_output", content: [{ type: "text", text: "پاسخ " }, { type: "text", text: "نهایی" }] },
    ],
  });
  assert.equal(result, "پاسخ \nنهایی");
});
