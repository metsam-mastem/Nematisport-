import test from "node:test";
import assert from "node:assert/strict";
import { summarizeProjectProgress } from "./project-progress.mjs";

test("project progress is calculated independently for implementation and verification", () => {
  const result = summarizeProjectProgress([
    { implementationStatus: "completed", verificationStatus: "passed" },
    { implementationStatus: "completed", verificationStatus: "not_run" },
    { implementationStatus: "in_progress", verificationStatus: "not_run" },
    { implementationStatus: "not_started", verificationStatus: "not_run" },
    { implementationStatus: "not_started", verificationStatus: "not_run" },
    { implementationStatus: "not_started", verificationStatus: "not_run" },
    { implementationStatus: "blocked", verificationStatus: "blocked" },
  ]);
  assert.deepEqual(result.implementation, { completed: 2, total: 7, percent: 29 });
  assert.deepEqual(result.verification, { completed: 1, total: 7, percent: 14 });
});

test("project progress returns zero for an empty milestone list", () => {
  const result = summarizeProjectProgress([]);
  assert.deepEqual(result.implementation, { completed: 0, total: 0, percent: 0 });
  assert.deepEqual(result.verification, { completed: 0, total: 0, percent: 0 });
});

test("project progress rejects unknown milestone states instead of inflating completion", () => {
  assert.throws(() => summarizeProjectProgress([
    { implementationStatus: "done-ish", verificationStatus: "passed" },
  ]), /invalid_project_progress_status/);
});
