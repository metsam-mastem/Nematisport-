import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("defines a single explicit Persian visual palette", async () => {
  const tokens = await read("../styles/design-tokens.css");
  for (const token of [
    "--ns-persian-ink",
    "--ns-persian-paper",
    "--ns-persian-saffron",
    "--ns-persian-turquoise",
    "--ns-persian-lapis",
    "--ns-persian-pomegranate",
    "--ns-persian-gradient",
  ]) {
    assert.ok(tokens.includes(token), `missing design token: ${token}`);
  }
});

test("loads the high-poly renderer progressively without a server-side WebGL dependency", async () => {
  const gallery = await read("../components/studio/template-gallery.tsx");
  const meshStyles = await read("../styles/high-poly-fabric-mesh.css");
  assert.match(landing, /dynamic\(\(\) => import\("@\/components\/high-poly-fabric-mesh"\)/);
  assert.match(landing, /ssr:\s*false/);
  assert.match(landing, /<HighPolyFabricMesh\s*\/>/);
  assert.match(meshStyles, /pointer-events:\s*none/);
  assert.match(meshStyles, /data-fallback="true"/);
});

test("exposes the visual template gallery as a standalone studio route", async () => {
  const page = await read("../app/studio/templates/page.tsx");
  const gallery = await read("../components/studio/template-gallery.tsx");
  assert.match(page, /VisualTemplateGallery/);
  assert.match(gallery, /استودیوی قالب‌های بصری/);
  assert.match(gallery, /sticker-sheet/);
  assert.match(gallery, /product-mesh/);
  assert.match(gallery, /aria-pressed/);
});
