# Implementation Plan — Nematisport

## Current implementation baseline
The repository provides a bilingual storefront, product and collection pages, enquiry submission, SQLite persistence, purchase-request checkout, PWA support and Android Termux/Proot runtime.

## Implemented foundation (verify against current main before relying on status)
- Next.js / React / TypeScript application.
- Persian RTL and English LTR routes.
- Storefront, product and collection presentation.
- SQLite data layer for enquiries, catalogue and purchase requests.
- Local PWA manifest and service worker.
- Termux / Debian proot runtime scripts.
- CI and ARM64 delivery artifact workflow.

## Explicitly out of scope
AI, LLM, agents, prompts, model inference, model downloads, AI providers and AI-specific API routes. Do not reintroduce without a separately approved architecture decision.

## Open implementation work
1. Deterministic dependencies: commit a reviewed package-lock.json and use npm ci.
2. Security: trusted proxy configuration, authenticated admin and server-side RBAC.
3. Catalogue: verify Telegram mappings, variants, prices, stock and media rights.
4. Enquiry and quotation: lifecycle, ownership, approval and customer follow-up.
5. Commerce: atomic stock reservation, expiry, cancellation and release.
6. Payment: signed callbacks, replay protection, idempotency and reconciliation; remain disabled until proven.
7. Manufacturing and printing: BOM, work orders, routing, QC and subcontracting.
8. Reliability: backup/restore drills, observability, E2E and real-device validation.
9. Commercial release: policies, support, rollback and signed release evidence.

See AGENTS.md, docs/COMMERCIAL-EXECUTION-PLAN.md and docs/REMEDIATION-REGISTER.md for mandatory execution rules.
