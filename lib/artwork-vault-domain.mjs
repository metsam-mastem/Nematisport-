import { randomUUID } from "node:crypto";

export const MAX_ARTWORK_BYTES = 50 * 1024 * 1024;
export const ARTWORK_SCAN_STATES = Object.freeze(["pending", "clean", "infected", "error"]);
export const ARTWORK_CONTENT_STATES = Object.freeze(["pending", "normalized", "blocked"]);
export const ARTWORK_REVIEW_STATES = Object.freeze(["pending", "approved", "changes_requested", "rejected"]);

const FORMATS = Object.freeze({
  ".pdf": { mimeType: "application/pdf", signature: (b) => b.subarray(0, 5).toString("ascii") === "%PDF-" },
  ".jpg": { mimeType: "image/jpeg", signature: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  ".jpeg": { mimeType: "image/jpeg", signature: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  ".png": { mimeType: "image/png", signature: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])) },
  ".tif": { mimeType: "image/tiff", signature: (b) => b.length >= 4 && (b.subarray(0,4).equals(Buffer.from([0x49,0x49,0x2a,0x00])) || b.subarray(0,4).equals(Buffer.from([0x4d,0x4d,0x00,0x2a]))) },
  ".tiff": { mimeType: "image/tiff", signature: (b) => b.length >= 4 && (b.subarray(0,4).equals(Buffer.from([0x49,0x49,0x2a,0x00])) || b.subarray(0,4).equals(Buffer.from([0x4d,0x4d,0x00,0x2a]))) },
  ".webp": { mimeType: "image/webp", signature: (b) => b.length >= 12 && b.toString("ascii",0,4) === "RIFF" && b.toString("ascii",8,12) === "WEBP" }
});

export function sanitizeArtworkDisplayName(value) {
  if (typeof value !== "string") throw new Error("invalid_filename");
  const name = value.normalize("NFKC").trim();
  if (!name || name.length > 180 || /[\\/\u0000-\u001f\u007f:]/.test(name) || name === "." || name === "..") {
    throw new Error("invalid_filename");
  }
  return name;
}

export function inspectArtworkFile({ filename, declaredMimeType = "", bytes, maxBytes = MAX_ARTWORK_BYTES }) {
  const displayName = sanitizeArtworkDisplayName(filename);
  const buffer = Buffer.from(bytes ?? []);
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX_ARTWORK_BYTES || buffer.length < 1 || buffer.length > maxBytes || buffer.length > MAX_ARTWORK_BYTES) {
    throw new Error("invalid_file_size");
  }
  const dot = displayName.lastIndexOf(".");
  const extension = dot >= 0 ? displayName.slice(dot).toLowerCase() : "";
  const format = FORMATS[extension];
  if (!format) throw new Error("unsupported_file_type");
  if (declaredMimeType && String(declaredMimeType).split(";")[0].trim().toLowerCase() !== format.mimeType) {
    throw new Error("declared_mime_mismatch");
  }
  if (!format.signature(buffer)) throw new Error("file_signature_mismatch");
  return Object.freeze({ displayName, extension: extension.slice(1), mimeType: format.mimeType, byteSize: buffer.length });
}

export function createArtworkStorageKey(assetId, extension) {
  if (typeof assetId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(assetId)) {
    throw new Error("invalid_artwork_id");
  }
  if (!["pdf","jpg","jpeg","png","tif","tiff","webp"].includes(extension)) throw new Error("unsupported_file_type");
  return "quarantine/" + assetId.toLowerCase() + "." + extension;
}

export function evaluateArtworkRelease({ scanStatus, contentStatus, reviewStatus, deleted = false }) {
  if (deleted || scanStatus === "infected" || scanStatus === "error" || contentStatus === "blocked" || reviewStatus === "rejected") {
    return Object.freeze({ releasable: false, state: "blocked" });
  }
  if (scanStatus !== "clean" || contentStatus !== "normalized" || reviewStatus !== "approved") {
    return Object.freeze({ releasable: false, state: "quarantined" });
  }
  return Object.freeze({ releasable: true, state: "approved_for_prepress" });
}

export function validateArtworkReview({ decision, note = "" }, asset) {
  if (!ARTWORK_REVIEW_STATES.includes(decision) || decision === "pending") throw new Error("invalid_review_decision");
  const normalizedNote = typeof note === "string" ? note.trim() : "";
  if (normalizedNote.length > 1000) throw new Error("review_note_too_long");
  if ((decision === "changes_requested" || decision === "rejected") && normalizedNote.length < 3) {
    throw new Error("review_note_required");
  }
  if (decision === "approved" && (!asset || asset.scanStatus !== "clean" || asset.contentStatus !== "normalized" || asset.deleted === true)) {
    throw new Error("artwork_not_safe_to_approve");
  }
  return Object.freeze({ decision, note: normalizedNote });
}

export function createArtworkAssetId() {
  return randomUUID();
}
