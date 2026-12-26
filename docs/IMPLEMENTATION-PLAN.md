# Implementation Plan — Nematisport

## Current implementation baseline
The repository provides a bilingual storefront, product and collection pages, enquiry submission, SQLite persistence, purchase-request checkout, PWA support and a Node.js application runtime.

## Implemented foundation
- Next.js / React / TypeScript application.
- Persian RTL and English LTR routes.
- Storefront, product and collection presentation.
- SQLite data layer for enquiries, catalogue and purchase requests.
- Web manifest and service worker.
- CI and reproducible dependency installation.

## Open implementation work
1. Deployment: select and verify the hosted Node.js profile, persistent storage and ingress policy.
2. Security: trusted proxy configuration, authenticated administration and server-side RBAC.
3. Catalogue: verify Telegram mappings, variants, prices, stock and media rights.
4. Enquiry and quotation: lifecycle, ownership, approval and customer follow-up.
5. Commerce: atomic stock reservation, expiry, cancellation and release.
6. Payment: signed callbacks, replay protection, idempotency and reconciliation; remain disabled until proven.
7. Manufacturing and printing: BOM, work orders, routing, QC and subcontracting.
8. Reliability: backup/restore drills, observability, E2E and real-device validation.
9. Native Android: define a separate Kotlin/Jetpack Compose implementation and delivery pipeline.
10. Commercial release: policies, support, rollback and signed release evidence.

See AGENTS.md, docs/COMMERCIAL-EXECUTION-PLAN.md and docs/REMEDIATION-REGISTER.md for mandatory execution rules.
