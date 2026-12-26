import test from "node:test";
import assert from "node:assert/strict";
import { readJsonBody } from "./read-json-body.mjs";

test("reads valid JSON from a request stream", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ok: true, count: 2 }),
  });
  assert.deepEqual(await readJsonBody(request), { ok: true, count: 2 });
});

test("accepts JSON media types with parameters and structured JSON suffixes", async () => {
  const withCharset = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: '{"ok":true}',
  });
  assert.deepEqual(await readJsonBody(withCharset), { ok: true });

  const structured = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/problem+json" },
    body: '{"title":"problem"}',
  });
  assert.deepEqual(await readJsonBody(structured), { title: "problem" });
});

test("rejects unsupported media types", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "text/plain" },
    body: "{}",
  });
  await assert.rejects(readJsonBody(request), /unsupported_media_type/);
});

test("rejects requests without a Content-Type header", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    body: "{}",
  });
  await assert.rejects(readJsonBody(request), /unsupported_media_type/);
});

test("rejects a request whose declared content length exceeds the limit", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json", "content-length": "1000" },
    body: "{}",
  });
  await assert.rejects(readJsonBody(request, 32), /request_too_large/);
});

test("rejects streamed bodies that exceed the limit without content length", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "x".repeat(128),
  });
  await assert.rejects(readJsonBody(request, 32), /request_too_large/);
});

test("rejects malformed JSON and invalid UTF-8", async () => {
  const malformed = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });
  await assert.rejects(readJsonBody(malformed), /invalid_json/);
  const invalidUtf8 = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: new Uint8Array([0xff, 0xfe]),
  });
  await assert.rejects(readJsonBody(invalidUtf8), /invalid_json/);
});
