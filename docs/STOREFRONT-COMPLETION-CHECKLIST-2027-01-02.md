# Nematisport Storefront Completion Checklist

**Control ID:** NMS-STOREFRONT-2027-01-02  
**Repository:** https://github.com/metsam-mastem/Nematisport-  
**Reference review:** PR #153 merged as `95f2847ddcccc61207c99048067d2a24390051dc`  
**Updated:** 2027-01-02  
**Rule:** A task is complete only when its acceptance evidence exists. Planned work, code presence, document count and commit count do not earn completion credit.

## Progress

**Verified storefront foundation: 35% (35 / 100 weighted points).**

The score is based on ten release gates below. Four gates currently have implementation evidence sufficient for PASS. It is not a claim that the store is commercially production-ready.

| Gate | Weight | Current state | Evidence / exit condition | Earned |
|---|---:|---|---|---:|
| G1 Public storefront and language routes | 10 | [x] PASS | Persian and English landing/store routes exist; RTL/LTR route semantics are present. | 10 |
| G2 Source-backed catalogue and product details | 10 | [x] PASS | Telegram media manifest, local media mirror, catalogue filters and product detail routes exist. Source data is explicitly not treated as verified commercial data. | 10 |
| G3 Cart and purchase-request intake | 10 | [x] PASS | Cart persistence, checkout form and `POST /api/checkout/requests` exist. Server recalculates price and stock; this is a request, not a confirmed paid order. | 10 |
| G4 Catalogue administration and publication | 15 | [ ] BLOCKED | Current admin catalogue screen is read-only. Connect approval evaluator to persistent draft records, append-only approval history, authorized APIs and atomic publication. | 0 |
| G5 Verified products, variants, price and inventory | 15 | [ ] BLOCKED | No seller-confirmed current price, variant-level stock, currency policy and media-rights evidence set is available for publication. | 0 |
| G6 Reservation and order lifecycle | 10 | [ ] NOT RUN | Implement atomic reservation, expiry, cancellation, release, immutable order snapshots, concurrency and idempotency tests. | 0 |
| G7 Payment, shipping and fulfilment | 10 | [ ] BLOCKED | Payment callbacks are disabled. Implement signed callbacks, replay protection, settlement reconciliation, shipping, delivery and refunds before activation. | 0 |
| G8 Admin roles, customer operations and audit | 5 | [x] PASS | PR #153 is merged. Scoped authorization, commercial operations and audit changes passed exact-head CI, PostgreSQL integration, Security analysis and Release delivery. This is code/test evidence, not proof of live production identity. | 5 |
| G9 Browser, accessibility, responsive and performance acceptance | 10 | [ ] NOT RUN | No passing browser E2E, automated accessibility report, manual RTL/LTR device matrix or performance baseline was found for this execution. | 0 |
| G10 Production release and recovery | 5 | [ ] NOT RUN | Verify hosting, trusted ingress, secrets, database topology, monitoring, backup/restore, rollback and release artifact. | 0 |
| **Total** | **100** | | | **35%** |

## Execution checklist — start to finish

### A. Repository and engineering baseline
- [x] Identify the target repository and default branch.
- [x] Inspect README, package scripts, runtime stack and project control documents.
- [x] Inspect recent pull requests and identify active overlapping work.
- [x] Inspect the existing store, product detail, cart, checkout and persistence paths.
- [x] Inspect the current catalogue review and approval evaluator boundaries.
- [x] Inspect current CI and security results for the active storefront PR.
- [ ] Reconcile all open PRs and stacked dependencies before release.
- [ ] Establish a clean, reproducible main-branch CI baseline.

### B. Storefront experience
- [x] Persian-first landing and store entry points exist.
- [x] English storefront routes exist.
- [x] Source catalogue supports search, brand/stock filters and sorting.
- [x] Product detail routes expose source images, sizes and source links.
- [ ] Complete product-family navigation and canonical category taxonomy.
- [ ] Add robust loading, empty, unavailable, error and offline states across all store routes.
- [ ] Verify keyboard, touch, focus, reduced-motion and screen-reader behavior.
- [ ] Verify responsive behavior on desktop, Android and narrow screens.
- [ ] Verify language switching, metadata, canonical URLs and localized SEO.
- [ ] Run visual regression and browser E2E tests.

### C. Catalogue and product data
- [x] Preserve Telegram source URLs and extraction provenance.
- [x] Preserve verified local media copies with byte count and SHA-256 metadata.
- [x] Keep source stock/prices separate from verified commercial data.
- [x] Add a pure catalogue approval evaluator.
- [x] Add a read-only source review page.
- [ ] Add a persistent import-draft and review queue.
- [ ] Add product, variant, SKU and media-asset CRUD behind server-side authorization.
- [ ] Add independent commercial, inventory, media-rights and catalogue approval decisions.
- [ ] Add append-only decision history and audit events.
- [ ] Add safe, transactionally consistent publish/unpublish operations.
- [ ] Add SQLite and PostgreSQL schema/migration parity for every new table.
- [ ] Import seller-confirmed products, variants, prices, currencies and stock.
- [ ] Confirm product image ownership/licensing and retain evidence references.
- [ ] Verify all product pages against the approved catalogue.

### D. Cart, checkout and orders
- [x] Cart state persists in the browser.
- [x] Cart supports quantity changes and item removal.
- [x] Checkout submits variant IDs and quantities, not trusted browser prices.
- [x] Server reads price and stock from persistence and writes a purchase request.
- [x] Purchase requests retain server-calculated line snapshots and idempotency.
- [x] Legacy stock-reserving order endpoint remains disabled.
- [ ] Add authenticated sales review and customer-facing request status.
- [ ] Define and implement quotation revisions and customer acceptance.
- [ ] Implement order creation from an accepted quotation/request.
- [ ] Implement inventory reservation, expiry, cancellation and release.
- [ ] Add concurrency, duplicate-submit, retry and rollback tests.
- [ ] Add order history, notifications, shipping and returns.

### E. Payments and commercial operations
- [x] Keep live payment activation disabled while lifecycle controls are incomplete.
- [ ] Select and approve the payment provider and jurisdictional operating model.
- [ ] Implement public callback endpoint and provider signature verification.
- [ ] Implement replay protection, idempotent settlement and amount reconciliation.
- [ ] Implement refunds, disputes and finance audit trail.
- [ ] Complete privacy, terms, returns, shipping, warranty and retention policies.

### F. Open-source reuse and supply chain
- [x] Inspect Medusa core and its MIT / Enterprise licensing boundary.
- [x] Inspect Medusa Next.js starter compatibility against the current Next.js/React stack.
- [x] Inspect Payload package licensing and current beta/version boundary.
- [x] Inspect Saleor Storefront's FSL-1.1-ALv2 restrictions.
- [x] Inspect Vercel Commerce stack and canary dependency choices.
- [x] Inspect Playwright's Apache-2.0 license and its suitability for E2E testing.
- [x] Record selective-reuse policy: no bulk-copying a second commerce platform into this app.
- [ ] Pin exact upstream commit/tag for every adopted source file or package.
- [ ] Add a third-party component register with notices, hashes, local patches and upgrade policy.
- [ ] Adopt a compatible browser E2E stack and run it in CI.
- [ ] Port only isolated components that pass compatibility, license, security and regression gates.

### G. Release and operations
- [x] Integrate PR #153 commercial operations, scoped authorization and monetary normalization.
- [ ] Reconcile #158 → #160 → #161 catalogue dependency chain.
- [ ] Reconcile #165 artwork vault and #141 database rehearsal against current main.
- [ ] Pass tests, typecheck, lint, dependency audit and production build on the final head.
- [ ] Pass route integration, database migration/parity and container smoke tests.
- [ ] Complete trusted ingress and distributed rate limiting.
- [ ] Select and verify production hosting and database topology.
- [ ] Complete backup and restore drill with approved RPO/RTO.
- [ ] Verify observability, alerting, rollback and release provenance.
- [ ] Obtain business-owner acceptance for catalogue and commercial claims.
- [ ] Release only after every blocker is closed or formally risk-accepted.

## Current blockers

1. **Catalogue is not yet a seller-approved product database.** The current public source catalogue is a reference gallery; imported Telegram records do not establish today's price, inventory or rights.
2. **Admin approval is not wired to persistence.** The evaluator and read-only review page exist, but no complete authorized approval/publish workflow is connected.
3. **Checkout is request-only.** No stock reservation or paid order is created.
4. **Payments remain disabled.** Callback, replay, settlement and refund lifecycle gates remain.
5. **Production acceptance is still separate from PR #153 integration.** PR #153 is merged and its exact-head CI, PostgreSQL integration, Security analysis and Release delivery passed. The merged code does not prove live OIDC/MFA, provider provisioning, production data migration or commercial acceptance.
6. **Production recovery is unverified.** Hosting, trusted ingress and restore evidence remain separate release gates.

## Active work and branch safety

- PR #158: catalogue decision ledger; branch is 16 commits ahead / 11 behind current main and must be reconstructed without replacing money-schema and streaming-preflight safeguards.
- PR #160 and #161: stacked catalogue import queue; integrate only after #158.
- PR #165: Artwork Vault metadata/quarantine; branch is 18 ahead / 7 behind and overlaps persistence/migration files.
- PR #141: PostgreSQL rehearsal importer; PR #140 is merged, but #141 still needs current-main reconciliation and destructive-target refusal tests.
- PR #146 and #147: server installation and native clients are separate release workstreams; #147 is stacked on #146.
- PR #142: project-management progress panel is stacked on #141; its metrics are a snapshot, not live GitHub synchronization.
- This checklist branch is independent and based on `main`; it does not merge or modify main.
- Do not merge, deploy, enable payment, alter production data or remove existing assets as part of checklist maintenance.

## Progress update protocol

For every execution pass:
1. Update only the affected checkbox and evidence row.
2. Link the exact PR, commit, CI run or test artifact.
3. Recalculate earned points from the gate weights above.
4. Keep `NOT RUN`, `BLOCKED`, `IN PROGRESS`, `PASS` and `FAIL` distinct.
5. Never award progress for plans, research alone, lines of code or unverified claims.


## Engineering changes recorded on 2027-01-02

- PR #153 integrated commercial operations, scoped RBAC and monetary normalization.
- PR #173 hardened CI/security workflows and added zizmor analysis.
- PR #175 refreshed the fast-track roadmap and OSS source register.
- PR #176 and #183 updated Roboto and variable Fontsource packages; PR #183 also updated zizmor-action to v0.9.2.
- PR #181 added the prebuilt Docker packaging path and bounded engineering task manifest.
- PR #182 refreshed production readiness and recorded the measured CI improvement: verify job 140 s → 75 s; Docker build 67 s → 9 s. This is an observed two-run comparison, not a controlled benchmark.
- PR #183 updated Estedad and Vazirmatn variable fonts to 6.0.0 and zizmor-action to v0.9.2; exact-head CI, PostgreSQL runtime, CodeQL, dependency audit and zizmor passed.

## Additional OSS reuse boundaries

- **Medusa:** use workflow-engine concepts (durable checkpoints, leases, retries, reverse-order compensation, transactional outbox and versioned workflows) as design references. Do not import its full runtime into the existing application.
- **Payload:** use admin/CMS patterns only; avoid creating a second source of truth for identity, catalogue and persistence.
- **Saleor Storefront:** its FSL-1.1-ALv2 license includes a Competing Use restriction; do not copy source into a commercial product without legal review.
- **Vercel Commerce:** reference UI/component organization only; the inspected stack uses different Next.js/Tailwind versions.
- **Playwright:** Apache-2.0 browser E2E candidate; not installed yet. Add only after defining critical journeys and CI budget.
- **OpenHands SDK / AgentSandbox:** evaluate for bounded, isolated code tasks. No agent runtime, credentials or merge/deploy permission has been provisioned.
