import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(resolve(root, "data/catalog/telegram-media-manifest.json"), "utf8"));

test("Telegram product media manifest has unique product codes", () => {
  const codes = manifest.items.map((item) => item.code);
  assert.equal(codes.length, 10);
  assert.equal(new Set(codes).size, codes.length);
});

test("each media record retains a source post and HTTPS Telegram CDN asset", () => {
  for (const item of manifest.items) {
    assert.match(item.post, /^https:\/\/t\.me\/nemati_sport\/\d+$/);
    assert.ok(item.images.length > 0);
    for (const image of item.images) {
      const url = new URL(image);
      assert.equal(url.protocol, "https:");
      assert.equal(url.hostname, "cdn4.telesco.pe");
    }
  }
});

test("catalogue image import does not claim unverified prices or stock", () => {
  for (const item of manifest.items) {
    assert.ok(["unknown", "out_of_stock"].includes(item.stockStatus));
    assert.equal("priceToman" in item, false);
  }
});
