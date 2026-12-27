# Project Roadmap — Nematisport

## Product objective
Build a Persian-first bilingual commerce and operations platform for sports/combat apparel manufacturing, custom production and commercial printing.

## Project control
- Live execution index: [GitHub issue #115](https://github.com/metsam-mastem/Nematisport-/issues/115).
- Evidence-based status and progress: [docs/PROJECT-STATUS.md](PROJECT-STATUS.md).
- Current remediation closure is tracked separately from overall product completion; do not infer product completion from a single percentage.

## Delivery sequence
1. Platform stabilization: reproducible dependencies, clean CI, release controls and source governance.
2. Hosted web delivery: managed ingress, TLS, persistent storage, observability and rollback.
3. Catalogue integrity: provenance, variant validation, price policy, stock source and media rights.
4. Customer operations: enquiries, quotation, assignment, follow-up and approvals.\n4A. AI receptionist: domain-specific intake, approved knowledge retrieval, consent-aware conversations, ticket routing and management reporting.
5. Commerce integrity: reservation, expiry, cancellation, release and immutable order snapshots.
6. Identity and administration: secure sessions, role provisioning, server-side authorization and audit.
7. Manufacturing and print: BOM, work orders, routing, prepress, QC and subcontracting.
8. Payments and fulfilment: signed callbacks, replay defense, reconciliation, shipping and returns.
9. Reliability and quality: restore drills, E2E, accessibility, performance and RTL/LTR device acceptance.
10. Native Android: separate Kotlin/Jetpack Compose application and release pipeline.

## Architecture guardrails
- Keep the hosted deployment single-instance while SQLite is the persistence engine.
- Do not horizontally scale multiple app instances against a shared SQLite file.
- Treat browser-supplied prices, discounts, stock and order states as untrusted.
- Treat source posts and media as provenance evidence, not proof of current commercial facts.
- Keep payment flows disabled until their full lifecycle is implemented and verified.
- Keep native Android delivery separate from the web/PWA package.

## Acceptance principles
- Every published product/service has an owner, current price policy, availability state, variant/specification data and media provenance.
- Every privileged operation is authorized server-side and audited.
- Every order transition is idempotent and transactionally consistent.
- Every release has reproducible build evidence, checksums and rollback instructions.
