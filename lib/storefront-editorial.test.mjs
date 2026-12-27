import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const stylesheet = new URL("../styles/storefront-editorial.css", import.meta.url);

test("storefront editorial system defines responsive, accessible visual behavior", async () => {
  const css = await readFile(stylesheet, "utf8");

  assert.match(css, /\.site\s*\{/);
  assert.match(css, /\.hero-art/);
  assert.match(css, /\.fabric-scene/);
  assert.match(css, /overflow:\s*clip/);
  assert.match(css, /@media\s*\(max-width:\s*680px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /--ns-accent/);
  assert.match(css, /font-family:\s*var\(--font-fa-display\)/);
});
