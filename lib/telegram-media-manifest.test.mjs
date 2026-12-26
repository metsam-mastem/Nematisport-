import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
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

test("codes 36, 41 and 42 use the independently verified Telegram source posts", () => {
  const expected = {
    "36": ["https://t.me/nemati_sport/141", "https://t.me/nemati_sport/145"],
    "41": ["https://t.me/nemati_sport/176", "https://t.me/nemati_sport/177"],
    "42": ["https://t.me/nemati_sport/178"],
  };
  for (const [code, posts] of Object.entries(expected)) {
    const item = manifest.items.find((entry) => entry.code === code);
    assert.ok(item, `missing catalog code ${code}`);
    assert.deepEqual(item.sourcePosts, posts);
    assert.equal(item.post, posts[0]);
  }
});

test("catalogue image import does not claim unverified prices or stock", () => {
  for (const item of manifest.items) {
    assert.ok(["unknown", "out_of_stock"].includes(item.stockStatus));
    assert.equal("priceToman" in item, false);
  }
});

test("product detail routes have valid source-backed identifiers and size options", () => {
  for (const item of manifest.items) {
    assert.match(item.code, /^\d{2,4}$/);
    assert.ok(item.nameFa.trim().length > 0);
    assert.ok(item.brand.trim().length > 0);
    assert.ok(item.sizes.length > 0);
    assert.equal(new Set(item.sizes).size, item.sizes.length);
  }
});

test("only source-confirmed stock states are represented", () => {
  const soldOut = manifest.items.filter((item) => item.stockStatus === "out_of_stock").map((item) => item.code);
  assert.deepEqual(soldOut.sort(), ["35", "38"]);
});

test("localAssets reference the shared verified media mirror with matching hashes", () => {
  for (const item of manifest.items) {
    assert.equal(item.localAssets.length, item.images.length);
    for (let index = 0; index < item.localAssets.length; index += 1) {
      const asset = item.localAssets[index];
      assert.equal(asset.sourceUrl, item.images[index]);
      assert.match(asset.sha256, /^[a-f0-9]{64}$/);
      const filePath = resolve(root, "public", asset.path.replace(/^\//, ""));
      assert.equal(existsSync(filePath), true, "missing local media: " + asset.path);
      const bytes = readFileSync(filePath);
      assert.equal(statSync(filePath).size, asset.bytes);
      assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
    }
  }
});
