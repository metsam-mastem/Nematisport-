# ADR-ART-0001 — Private Artwork Object Storage

- **Status:** Conditional staging candidate; production provider not selected
- **Date:** 2027-01-02
- **Decision owners:** Project owner and engineering
- **Related work:** [Issue #166](https://github.com/metsam-mastem/Nematisport-/issues/166), [Issue #167](https://github.com/metsam-mastem/Nematisport-/issues/167), [Artwork Vault Architecture](../ARTWORK-VAULT-ARCHITECTURE.md)

## Context

Artwork files are customer-confidential business assets. The application currently has a metadata/quarantine contract, but no configured durable object store, upload endpoint, scanner or download endpoint. The current deployment direction includes Vercel. Instance-local filesystems are not a durable multi-instance/serverless storage layer.

The system must not accept customer uploads until the owner confirms the hosting project, storage account, region, retention/backup policy and staging credentials. This ADR does not create a store or enable the feature.

## Decision

1. **Preferred staging candidate: Vercel Blob Private**, only if the project owner confirms that the relevant application is deployed on Vercel and approves using the same provider account.
2. **Portable alternative: Cloudflare R2 private bucket**, if provider independence, S3 compatibility, region/cost requirements or existing account ownership make it the better fit.
3. **No production selection yet.** The preferred candidate is a route to a staging qualification, not permission to enable uploads.
4. Implement a provider-neutral application boundary. Provider SDKs stay behind a server-only adapter; browser code receives only narrowly scoped, short-lived upload authorization after identity, ownership, CSRF/origin and quota checks.
5. Persist only provider identifier, opaque object key, expected/verified size, SHA-256, detected media type, state and provenance. Never persist credentials or reusable signed URLs.
6. Keep quarantine objects private and inaccessible through public CDN routes. All reads require application authorization and short-lived scoped access.
7. Do not use the application instance filesystem for durable artwork in serverless or multi-instance deployments.

## Why Vercel Blob Private is the first staging candidate

- It is the shortest integration path when the application is already deployed on Vercel.
- Private stores require authenticated access; the application must still enforce per-user and per-asset authorization.
- Client uploads send bytes directly to storage rather than through a Next.js Function request body, avoiding the documented 4.5 MB Function body limit.
- Private-store support and APIs must be verified against the exact installed SDK version before implementation.
- A Private store's access mode is selected at creation and cannot be changed later; owner confirmation is required before provisioning.

Official references:
- [Vercel Blob private storage](https://vercel.com/docs/vercel-blob/private-storage)
- [Vercel Blob client uploads](https://vercel.com/docs/vercel-blob/client-upload)
- [Vercel Blob usage and pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing)

## Why Cloudflare R2 remains the alternative

- S3-compatible API supports a provider-neutral object-storage adapter and common S3 tooling.
- Presigned URLs support scoped browser transfers, subject to strict CORS and bucket policy.
- Provider independence may be preferable if hosting changes or the owner already operates Cloudflare.

Official references:
- [R2 S3 API compatibility](https://developers.cloudflare.com/r2/api/s3/api/)
- [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
- [R2 CORS](https://developers.cloudflare.com/r2/buckets/cors/)

## Required staging qualification

Before accepting uploads, record evidence for all of the following:

- Owner confirms provider, account, project, region and environment mapping.
- Private-only access is verified; anonymous GET/HEAD is denied.
- Server creates a short-lived, object-key-scoped upload grant after authorization.
- CORS permits only the exact preview/production origins, methods and required headers.
- Upload completion independently checks object existence, content length, checksum and expected metadata.
- Replayed, expired, wrong-key and cross-owner grants are rejected.
- Server-side read authorization is checked before issuing any download grant.
- Create, HEAD, GET, DELETE, checksum mismatch and timeout tests pass in staging.
- Retention, deletion, backup/restore and cost/usage alerts are documented.
- Secrets are supplied through the hosting secret/OIDC mechanism and never committed.

## Release gates and non-goals

This ADR does **not**:
- provision a Blob store or R2 bucket;
- add credentials or SDK dependencies;
- expose upload, preview or download endpoints;
- claim antivirus scanning, CDR or normalization is available;
- allow an asset to leave quarantine;
- change customer orders, payment, stock or production state.

Issue #167 may proceed with provider-neutral intent/completion design and tests, but provider-backed integration remains disabled until this ADR's staging evidence is attached. Issue #168 remains a separate isolated worker and human-review gate.

## Revisit triggers

Re-evaluate the provider if hosting moves away from Vercel, data residency/contract terms are unsuitable, private transfer costs exceed the agreed budget, the owner already has an approved S3-compatible platform, or restore/retention evidence fails.
