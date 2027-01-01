import test from "node:test";
import assert from "node:assert/strict";
import { inspectArtworkFile, sanitizeArtworkDisplayName, createArtworkStorageKey, evaluateArtworkRelease, validateArtworkReview, MAX_ARTWORK_BYTES } from "./artwork-vault-domain.mjs";

const png = Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,0]);
const pdf = Buffer.from("%PDF-1.7\n");
const jpeg = Buffer.from([0xff,0xd8,0xff,0xdb,0,0]);
const tiff = Buffer.from([0x49,0x49,0x2a,0x00,0,0,0,0]);
const webp = Buffer.from("RIFF0000WEBPVP8 ");

test("accepts supported artwork signatures and returns normalized metadata", () => {
  assert.deepEqual(inspectArtworkFile({filename:"front.PNG",declaredMimeType:"image/png",bytes:png}), {displayName:"front.PNG",extension:"png",mimeType:"image/png",byteSize:12});
  assert.equal(inspectArtworkFile({filename:"proof.pdf",declaredMimeType:"application/pdf",bytes:pdf}).mimeType,"application/pdf");
  assert.equal(inspectArtworkFile({filename:"photo.jpeg",bytes:jpeg}).extension,"jpeg");
  assert.equal(inspectArtworkFile({filename:"scan.tif",bytes:tiff}).mimeType,"image/tiff");
  assert.equal(inspectArtworkFile({filename:"mock.webp",bytes:webp}).mimeType,"image/webp");
});

test("rejects active, archive and unsupported formats", () => {
  for (const filename of ["active.svg","design.eps","source.ai","archive.zip","page.html","macro.psd"]) assert.throws(() => inspectArtworkFile({filename,bytes:png}), /unsupported_file_type/);
});

test("does not trust declared MIME type or extension without matching file signature", () => {
  assert.throws(() => inspectArtworkFile({filename:"image.png",declaredMimeType:"image/jpeg",bytes:png}), /declared_mime_mismatch/);
  assert.throws(() => inspectArtworkFile({filename:"image.png",bytes:pdf}), /file_signature_mismatch/);
  assert.throws(() => inspectArtworkFile({filename:"image.jpg",bytes:Buffer.from("not an image")}), /file_signature_mismatch/);
});

test("rejects empty, oversized and invalid limits", () => {
  assert.throws(() => inspectArtworkFile({filename:"empty.png",bytes:Buffer.alloc(0)}), /invalid_file_size/);
  assert.throws(() => inspectArtworkFile({filename:"large.png",bytes:Buffer.alloc(9),maxBytes:8}), /invalid_file_size/);
  assert.throws(() => inspectArtworkFile({filename:"large.png",bytes:Buffer.alloc(1),maxBytes:MAX_ARTWORK_BYTES+1}), /invalid_file_size/);
});

test("normalizes and rejects unsafe display filenames", () => {
  assert.equal(sanitizeArtworkDisplayName("  طرح نهایی.png  "),"طرح نهایی.png");
  for (const filename of ["../secret.png","folder\\file.png","bad:name.png","bad\u0000name.png","..",""]) assert.throws(() => sanitizeArtworkDisplayName(filename), /invalid_filename/);
});

test("storage keys are server-generated and constrained to quarantine", () => {
  assert.equal(createArtworkStorageKey("123e4567-e89b-42d3-a456-426614174000","pdf"),"quarantine/123e4567-e89b-42d3-a456-426614174000.pdf");
  assert.throws(() => createArtworkStorageKey("../../public/x","pdf"), /invalid_artwork_id/);
  assert.throws(() => createArtworkStorageKey("123e4567-e89b-42d3-a456-426614174000","svg"), /unsupported_file_type/);
});

test("artwork stays quarantined until scan, normalization and human approval all pass", () => {
  assert.deepEqual(evaluateArtworkRelease({scanStatus:"pending",contentStatus:"pending",reviewStatus:"pending"}),{releasable:false,state:"quarantined"});
  assert.deepEqual(evaluateArtworkRelease({scanStatus:"clean",contentStatus:"pending",reviewStatus:"approved"}),{releasable:false,state:"quarantined"});
  assert.deepEqual(evaluateArtworkRelease({scanStatus:"clean",contentStatus:"normalized",reviewStatus:"pending"}),{releasable:false,state:"quarantined"});
  assert.deepEqual(evaluateArtworkRelease({scanStatus:"clean",contentStatus:"normalized",reviewStatus:"approved"}),{releasable:true,state:"approved_for_prepress"});
  assert.deepEqual(evaluateArtworkRelease({scanStatus:"infected",contentStatus:"normalized",reviewStatus:"approved"}),{releasable:false,state:"blocked"});
  assert.deepEqual(evaluateArtworkRelease({scanStatus:"clean",contentStatus:"blocked",reviewStatus:"approved"}),{releasable:false,state:"blocked"});
});

test("requires a reason for rejection or requested changes and blocks premature approval", () => {
  const clean={scanStatus:"clean",contentStatus:"normalized",reviewStatus:"pending"};
  assert.deepEqual(validateArtworkReview({decision:"approved"},clean),{decision:"approved",note:""});
  assert.throws(() => validateArtworkReview({decision:"approved"},{scanStatus:"pending",contentStatus:"pending",reviewStatus:"pending"}),/artwork_not_safe_to_approve/);
  assert.throws(() => validateArtworkReview({decision:"rejected",note:" "},clean),/review_note_required/);
  assert.deepEqual(validateArtworkReview({decision:"changes_requested",note:"رزولوشن کافی نیست"},clean),{decision:"changes_requested",note:"رزولوشن کافی نیست"});
  assert.throws(() => validateArtworkReview({decision:"pending"},clean),/invalid_review_decision/);
});
