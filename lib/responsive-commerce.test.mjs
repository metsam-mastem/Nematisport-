import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("loads the responsive commerce layer after the base visual system", async () => {
  const layout = await read("../app/layout.tsx");
  const responsive = await read("../styles/responsive-commerce.css");
  assert.match(layout, /responsive-commerce\.css/);
  assert.match(responsive, /@media\s*\(max-width:\s*1024px\)/);
  assert.match(responsive, /@media\s*\(max-width:\s*760px\)/);
  assert.match(responsive, /@media\s*\(pointer:\s*coarse\)/);
  assert.match(responsive, /prefers-reduced-motion:\s*reduce/);
  assert.match(responsive, /:focus-visible/);
});

test("keeps social destinations evidence-based and exposes the verified Telegram channel", async () => {
  const landing = await read("../components/landing.tsx");
  assert.match(landing, /https:\/\/t\.me\/nemati_sport/);
  assert.match(landing, /aria-label=.*Telegram/i);
  assert.doesNotMatch(landing, /instagram\.com\/(?:nemati_sport|nematisport)/i);
});

test("maps the homepage product gallery to the actual combat-apparel source category", async () => {
  const landing = await read("../components/landing.tsx");
  assert.match(landing, /className: "visual-combat"/);
  assert.doesNotMatch(landing, /"visual-team"| "visual-train"| "visual-custom"/);
  assert.match(landing, /labelEn: item\.code === "36".*Professional kickboxing shorts/);
  assert.match(landing, /localAssets\?\.\[0\]\?\.path/);
});

test("shows the persisted inquiry reference only after the API returns it", async () => {
  const form = await read("../components/order-inquiry-form.tsx");
  assert.match(form, /const result: unknown = await response\.json\(\)/);
  assert.match(form, /typeof result\.inquiryId === "string"/);
  assert.match(form, /<strong dir="ltr">\{inquiryId\}<\/strong>/);
  assert.match(form, /missing_inquiry_reference/);
});
