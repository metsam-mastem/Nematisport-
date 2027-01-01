# Artwork Vault — Architecture and Delivery Contract

Status: design/metadata foundation only. This document does not claim that a customer upload endpoint or a production storage provider is deployed.

## Purpose

Provide a private, version-aware evidence store for print artwork. Keep source files away from the public web root, separate customer upload from prepress approval, and preserve a review trail.

## Supported initial intake formats

- PDF (application/pdf)
- JPEG (image/jpeg)
- PNG (image/png)
- TIFF (image/tiff)
- WebP (image/webp)

Initial denylist-by-omission: SVG, HTML, XML, ZIP, EPS, AI and PSD. These can contain active content, complex parser attack surfaces, archives or embedded objects. Reconsider only with a dedicated sandboxed parser/normalizer and a documented business need.

Initial maximum: 50 MiB per asset. The final deployed edge/storage limit must be equal or lower. Browser MIME and filename are hints only; server-side signature detection is mandatory.

## State model

upload → quarantined → scan clean → content normalized → human review → approved for prepress

Terminal or hold states: infected, scan_error, blocked, changes_requested, rejected, deleted.

A clean antivirus result alone is insufficient. Raster images must be decoded and re-encoded in a resource-limited worker with metadata stripped. PDFs require malware scanning and a dedicated PDF policy/CDR pass before approval. SVG is not accepted in the initial contract. No source file is served inline from the application origin.

## Storage boundary

- Storage adapter contract must support private put/get/head/delete, server-generated object keys, checksum/size verification, and short-lived scoped upload/download authorization.
- Local filesystem storage is permitted only for self-hosted single-host installations with a durable volume outside the repository and web root, strict filesystem permissions and backup coverage.
- Serverless/Vercel deployments must not use instance-local disk for durable artwork. They require a dedicated S3-compatible/private object store and short-lived presigned uploads, or the feature remains disabled.
- Never store uploads in public/; never derive paths from the client filename.
- Do not persist a provider secret or signed URL in the database. Persist provider name, opaque key, size, SHA-256, MIME detected, status and provenance only.
- Public antivirus submission services are not a default because artwork can contain confidential designs and personal data.

## Authorization and audit

- Require an authenticated customer or staff identity before creating an upload intent.
- Authorize access to the related inquiry/order at the data boundary; opaque IDs are not authorization.
- Customer may read only their own artwork; manager access is limited to the assigned print scope; admin access requires explicit permission.
- Review decisions are append-only events with actor, timestamp, decision and bounded note.
- Approve only after scan status is clean and content normalization is complete.
- Downloads must check authorization, use short-lived access or a protected stream, set Content-Disposition: attachment and X-Content-Type-Options: nosniff.
- Rate-limit upload intents and completions; enforce per-file, per-user, per-inquiry and storage quota limits.

## Data contract

artwork_assets stores ownership, inquiry association, generated storage key, provider, original display name, detected MIME/extension, byte size, SHA-256, upload/scan/normalization/review states and timestamps.

artwork_review_events stores immutable human decisions. Current status is a projection; the event history is the audit evidence.

SQLite and PostgreSQL definitions must remain equivalent and pass the existing schema parity suite. Metadata rows must never imply that the underlying bytes are durable or safe.

## Acceptance gates

1. Provider and hosting topology selected; durable private storage verified in staging.
2. Upload intent and completion endpoints require identity, ownership/scope, CSRF/origin protection and quotas.
3. Stream or direct-upload with a short-lived scoped credential; verify checksum, byte count and object metadata on completion.
4. Quarantine objects are inaccessible to customers, managers and public CDN routes.
5. Scanner and normalizer workers have bounded CPU, memory, file size, timeout and no unnecessary network egress.
6. Negative tests cover spoofed MIME, double extensions, malformed signatures, oversized streams, path traversal, replay, cross-owner access, cross-scope access, missing scanner, failed normalization and expired upload grants.
7. Human approve/reject/request-changes creates append-only review events; approval cannot bypass scan/normalization.
8. SQLite/PostgreSQL migration, rollback, schema parity, backup/restore and retention/deletion evidence pass.
9. Prepress handoff references only an approved immutable asset version and never changes stock/payment/production state implicitly.

## Research basis

- OWASP File Upload Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- Next.js Backend for Frontend / file handling: https://nextjs.org/docs/app/guides/backend-for-frontend
- AWS presigned URL integrity guidance: https://aws.amazon.com/blogs/compute/securing-amazon-s3-presigned-urls-for-serverless-applications/
- OWASP Next.js Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Nextjs_Security_Cheat_Sheet.html

## Explicit non-goals of this foundation

No live upload endpoint, object-storage provider, antivirus engine, PDF CDR service, image normalization worker, customer UI, download endpoint, production job transition or payment/stock mutation is enabled by this foundation.
