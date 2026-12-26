import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase, consumeRateLimit } from "./local-db.mjs";

function withDatabase(run) {
  const directory = mkdtempSync(join(tmpdir(), "nematisport-rate-limit-"));
  const filename = join(directory, "test.sqlite");
  try { return run(filename); }
  finally { closeLocalDatabase(filename); rmSync(directory, { recursive: true, force: true }); }
}

test("isolates rate-limit counters by scope for the same client key", () => withDatabase((filename) => {
  assert.equal(consumeRateLimit("inquiry", "client-a", 1, 60_000, filename), true);
  assert.equal(consumeRateLimit("checkout", "client-a", 1, 60_000, filename), true);
  assert.equal(consumeRateLimit("inquiry", "client-a", 1, 60_000, filename), false);
}));

test("resets an expired rate-limit window", () => withDatabase((filename) => {
  const originalNow = Date.now;
  let now = 1_800_000_000_000;
  Date.now = () => now;
  try {
    assert.equal(consumeRateLimit("inquiry", "client-b", 1, 1_000, filename), true);
    assert.equal(consumeRateLimit("inquiry", "client-b", 1, 1_000, filename), false);
    now += 1_001;
    assert.equal(consumeRateLimit("inquiry", "client-b", 1, 1_000, filename), true);
  } finally {
    Date.now = originalNow;
  }
}));
