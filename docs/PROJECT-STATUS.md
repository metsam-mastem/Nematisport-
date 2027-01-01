# Project Status and Execution Control — Nematisport

**Document ID:** NMS-STATUS-001  
**Version:** 1.7.0  
**As of:** 2026-12-27  
**Control issue:** https://github.com/metsam-mastem/Nematisport-/issues/115  
**Baseline:** main @ 6948ef6ce7adb5f867b11824561661efecd0653d

## 1. Status summary

- Product: Persian-first bilingual commerce and operations platform for sports/combat apparel, custom production and commercial printing.
- Application stack: Next.js 15, React 19 and TypeScript. The current repository includes SQLite persistence; hosted PostgreSQL migration remains a separate required architecture workstream before authoritative multi-user production operation.
- Production topology: NOT RUN. Owner-controlled Linux VPS/dedicated server is the selected target; server provisioning, DNS cutover and production deployment have not been performed. Any managed preview is temporary and non-essential.
- Commercial release: BLOCKED by unresolved ingress, identity, persistence, catalogue approval, payment, manufacturing, restore, quality and legal acceptance.
- Repository authorization: this execution has explicit owner authorization for repository changes and the listed merges. No production deployment, external provider selection, payment activation or destructive data change has been performed.

## 2. Evidence-based progress

### Remediation closure

The remediation register contains 12 findings. Three are PASS: COM-01, REL-01 and REL-02.

```text
Release-remediation closure: [███░░░░░░░] 25% (3 / 12)
PASS: 3 | PARTIAL: 1 | IN PROGRESS: 1 | unresolved: 7
```

This is the remediation-register closure ratio only. It is not overall product completion. Weighted product progress remains NOT RUN until workstream weights and acceptance criteria are defined.

### Integrated changes

| PR | Change | Integration evidence |
|---|---|---|
| #114 | Read-only commerce analytics dashboard | MERGED; CI 52148249565 PASS; Security 52148249613 PASS; commit bdecefb19ae698d436fa929c79e3a844e5108632 |
| #116 | Project status and execution tracking | MERGED; CI 52148968289 PASS; Security 52148968156 PASS; commit 6af7d70c7654bcce5ac4cb367ef40f47916212e7 |
| #117 | Protected read-only catalogue source review | MERGED; CI 52149126795 PASS; Security 52149126924 PASS; commit aa2d6366170097a74183d8f474225f4aa6c2edca |
| #118 | Evidence-based catalogue approval evaluator | MERGED; CI 52150106767 PASS; Security 52150106836 PASS; commit 264d7879bb112be9999f550cf8a357cc9ccfe3bc |
| #119 | Project status refresh after verified integrations | MERGED; CI 52150446000 PASS; Security 52150445961 PASS; commit 00a24858241fa1de453dcf83c6f70c0ea7805842 |
| #122 | PostgreSQL migration architecture and SQLite inventory | MERGED; CI 52151182900 PASS; Security 52151182837 PASS; commit 25bcb3d6a36efc152e49a562672f888aee8dbd68 |
| #124 | PostgreSQL runtime configuration contract | MERGED; CI 52151577184 PASS; Security 52151577185 PASS; commit 0704f178ef522df3b8c7a615321d37d88cc44f46 |
| #125 | PostgreSQL transaction lifecycle helper | MERGED; CI 52151957836 PASS; Security 52151957948 PASS; commit 91b0573bd2dc8f3f282ad323eb35832c1f2d3ef9 |
| #127 | PostgreSQL driver and migration dependencies | MERGED; CI 52152950508 PASS; Security 52152950512 PASS; commit ef1d2fd82019f6f2217497f78969043775c6ffbd |
| #128 | PostgreSQL pool lifecycle and metrics | MERGED; CI 52153043450 PASS; Security 52153043493 PASS; commit b59a6d57568c2e51470cff531cffee33d284f0ed |
| #129 | Real PostgreSQL runtime and integration checks | MERGED; CI 52153582651 PASS; Security 52153582499 PASS; PostgreSQL 15 integration 52153582482 PASS; commit 8bf445431af42808cf674ac5ce4e0de05fc528f6 |
| #130 | Project status refresh after PostgreSQL runtime integration | MERGED; CI 52153945619 PASS; Security 52153945612 PASS; commit 4f227d7d32cef6c5fe5ab51d9865ade453cf45f8 |
| #131 | Initial PostgreSQL schema migration | MERGED; CI 52154607250 PASS; Security 52154607196 PASS; PostgreSQL 15 migration lifecycle 52154607205 PASS; commit 6948ef6ce7adb5f867b11824561661efecd0653d |

### Current blockers

- SEC-02 issue #83: BLOCKED — trusted production ingress, origin isolation and distributed client rate limiting are not verified.
- Project control issue #115: PASS — execution index and evidence log are active.
- PostgreSQL production provider/database: NOT RUN — no provider selected or provisioned.
- SQLite data export/import: NOT RUN — no live database snapshot inspected or moved.
- Business repository cutover: NOT RUN — all customer/admin routes still use SQLite.

### PostgreSQL runtime and schema integration

PRs #127–#131 establish the PostgreSQL runtime and an empty-target schema. The ephemeral PostgreSQL 15 workflow verifies real connection, transaction commit/rollback, pool metrics, ten tables, type mappings, unique/idempotency constraints, foreign-key delete actions, indexes, JSONB validation, migration up/idempotent up/down/absence/reapply.

Schema migration status is PASS in CI only. No live SQLite records have been imported; no customer or admin route has been switched; no production provider or credential has been selected.

### Current database migration decision

- ADR-DB-0001 selects `pg` + `node-pg-migrate`, direct parameterized SQL, bounded process-local connection pools and a separate migration job; this is an implementation decision, not a provider selection: `docs/adr/ADR-DB-0001-postgresql-driver-and-migration-strategy.md`.
- `docs/PERSISTENCE-MIGRATION-INVENTORY.md` maps the ten SQLite tables, constraints, indexes, type conversions and migration risks. Static source inventory is PASS; live database inventory and data migration remain NOT RUN.
- PR #124 added `lib/postgres-config.mjs` and 12 tests: strict PostgreSQL URL/TLS/production-credential validation and bounded pool/timeouts.
- PR #127 pinned `pg@8.23.1`, `node-pg-migrate@9.0.1`, `@types/pg@8.23.1`, lockfile and `db:migrate` script.
- PR #128 added the process-scoped Pool lifecycle, sanitized idle-client error metadata, graceful shutdown and safe pressure counters.
- PR #129 connected the actual `pg.Pool` and added a dedicated ephemeral PostgreSQL 15 integration workflow. The integration confirms a real query, transaction commit/rollback and pool pressure metrics.
- PR #131 added the initial ten-table target schema, explicit line positions, preserved key/FK constraints and seven indexes. CI verifies up, idempotent up, down, schema absence, reapply, type mappings, JSONB, FK delete actions and idempotency constraints.
- PR #125 added `lib/postgres-transaction.mjs` and eight tests: same-client transaction boundaries, rollback, failure aggregation and release. It is not yet connected to a live PostgreSQL pool.
- Official references reviewed: node-postgres pooling and transaction contracts; node-pg-migrate advisory lock/dry-run/transaction behavior; PostgreSQL constraint validation and concurrent index build guidance.

### Provider cost research (2026-12-27)

| Candidate | Published entry profile | Operational trade-off |
|---|---|---|
| Neon | Free: 1 GB database, 100 CU-hours/month, 5 GB egress; paid Launch is usage-based | Suitable for isolated staging/CI; Free scale-to-zero and limited restore history do not establish production recovery readiness |
| Supabase | Free: 500 MB and inactivity pause; Pro database-only baseline $25/month with daily backups retained 7 days and $10 compute credits | Convenient managed service; paid tier needed for non-pausing and routine backups |
| Railway | Hobby base $5/month plus CPU/RAM/storage usage; scheduled default database backups and PITR are Pro/Enterprise features | Convenient co-location with app; calculate metered use and backup tier |
| Hetzner VPS | EU shared-vCPU options; exact price depends on region, IPv4 and size | Potentially lowest steady-state cost, but PostgreSQL operations, backups, restore, monitoring and upgrades are self-managed |

Official references: https://neon.com/docs/introduction/plans ; https://supabase.com/pricing ; https://supabase.com/docs/guides/platform/manage-your-usage/compute ; https://docs.railway.com/pricing/plans ; https://docs.railway.com/volumes/backups ; https://www.hetzner.com/European-cloud/ . No provider is selected. Free tiers are development/staging candidates only until their backup, pause, availability and recovery limits are acceptable.

## 2A. AI receptionist implementation — 2026-12-28

- Branch: `feat/nematisport-ai-receptionist-v1-final`
- Integration: PR #151 merged into `main`; merge commit `bedd9d7804bf7b4bce0f22f7fb66e3dd3dd038aa`.
- Scope: Nematisport-specific public chat, repository-derived knowledge seed, admin knowledge approval, consent-aware conversations, existing order-enquiry integration, support tickets, ticket status history, recent conversation reporting and operational metrics.
- Persistence: seven additive AI tables, order-enquiry conversation linkage and consent metadata; SQLite initialization and PostgreSQL migration are aligned.
- Model runtime: provider-neutral OpenAI-compatible adapter. Production generation remains BLOCKED until the server-side endpoint, model, API key and visitor secret are configured.
- Knowledge import: TXT, MD, CSV, JSON and HTML text files plus pasted content. PDF/DOCX extraction and URL crawling are NOT RUN.
- Exact-head and post-merge verification: PASS — unit tests, typecheck, lint, dependency audit, Next.js build, protected route integration, PostgreSQL migration/rollback, schema parity, migration preflight, Docker Compose validation, Docker image build, container readiness smoke test, CodeQL and release packaging.
- Production readiness: NOT RUN. Privacy/retention approval, real-source curation, Persian model evaluation and staging acceptance remain required.

## 3. Workstream status

Statuses are restricted to PASS, FAIL, NOT RUN and BLOCKED. PASS requires linked acceptance evidence, not code presence alone.

| ID | Workstream | Status | Exit condition |
|---|---|---|---|
| WS-00 | Repository stabilization and PR reconciliation | PASS | PRs #114, #116, #117, #118, #119, #122, #124, #125, #127, #128, #129, #130 and #131 integrated with successful CI/security evidence |
| WS-01 | Hosting topology, ingress, durable storage and recovery | BLOCKED | Select production runtime; verify ingress, origin isolation, hosted PostgreSQL, backup and restore |
| WS-02 | Catalogue provenance and approval | NOT RUN | Persist provenance and append-only approvals; enforce admin authorization; verify publish gate end to end |
| WS-03 | Identity, MFA/recovery and scoped authorization | BLOCKED | Complete API authorization inventory, MFA/recovery policy and live OIDC staging |
| WS-04 | CRM, enquiry and quotation lifecycle | NOT RUN | Enquiry → assignment → quote version → approval → customer response |
| WS-05 | Order and inventory state machine | BLOCKED | Atomic reservation, expiry, cancellation, release, idempotency and concurrency tests |
| WS-06 | Payment, ledger, fulfilment and returns | BLOCKED | Signed callbacks, replay defense, reconciliation, refund and delivery evidence |
| WS-07 | Manufacturing and print operations | NOT RUN | BOM, routing, work orders, prepress, QC, defects/rework and subcontracting traceability |
| WS-08 | Customer support and after-sales | NOT RUN | Consent-aware communication, cases, returns and resolution ownership |
| WS-09 | Reliability, security, accessibility and E2E | BLOCKED | Hosted restore, route E2E, RTL/LTR device tests, performance and rollback |
| WS-10 | Analytics, reporting and observability | BLOCKED | First read-only analytics dashboard merged; scoped manager/finance reports, KPI completeness, exports, alerts and telemetry remain |
| WS-11 | Commercial release and rollback | BLOCKED | Legal approval, verified catalogue/capacity, support process, release sign-off and rollback evidence |

## 4. Dependency-based delivery schedule

Planning estimate only. Start: 2026-12-28. Baseline finish: 2027-02-24. Dependency critical path: 42 working days (Monday–Friday, excluding 2027-01-01). A 5–9 working-day buffer extends the planning window to approximately 2027-03-03 through 2027-03-09. Three-point PERT expected sequential effort: 51.67 working days; 80% sequential estimate: 54.38 days (likely range 48.4–54.9). These are estimates, not measured velocity or a commitment. Re-estimate after each accepted workstream and provider decision.

| Sequence | Work package | Planned days | Planned window |
|---:|---|---:|---|
| 1 | Repository reconciliation and PostgreSQL migration design | 2 | 2026-12-28 – 2026-12-29 |
| 2 | Project control and evidence baseline | 2 | 2026-12-30 – 2026-12-31 |
| 3 | SEC-02 ingress and production topology verification | 3 | 2027-01-04 – 2027-01-06 |
| 4 | SEC-02 edge/application limiting and regression tests | 4 | 2027-01-07 – 2027-01-12 |
| 5 | SEC-03 authorization inventory, MFA/recovery and OIDC staging | 6 | 2027-01-04 – 2027-01-11 |
| 6 | Catalogue persistence and approval workflow | 5 | 2027-01-04 – 2027-01-08 |
| 7 | CRM enquiry and quotation lifecycle | 6 | 2027-01-11 – 2027-01-18 |
| 8 | Order and inventory reservation state machine | 6 | 2027-01-19 – 2027-01-26 |
| 9 | Manufacturing and print work-order traceability | 7 | 2027-01-27 – 2027-02-04 |
| 10 | Payment and fulfilment qualification | 6 | 2027-01-27 – 2027-02-03 |
| 11 | Analytics and observability expansion | 5 | 2027-02-05 – 2027-02-11 |
| 12 | E2E, restore, accessibility, performance and legal acceptance | 6 | 2027-02-12 – 2027-02-19 |
| 13 | Commercial release gate and rollback rehearsal | 3 | 2027-02-22 – 2027-02-24 |

Critical path: repository baseline → ingress/persistence and catalogue approval → CRM/quotation → order/inventory state machine → manufacturing/print traceability → analytics/observability → E2E/restore/legal acceptance → release gate. SEC-02 and SEC-03 run in parallel where dependencies permit.

## 5. Next execution queue

1. Implement asynchronous PostgreSQL catalogue read repository and compare output shape/order/numeric semantics against the existing SQLite function.
2. Build read-only SQLite snapshot export, data validation and deterministic rowid-to-line_position mapping.
3. Add restartable PostgreSQL import/backfill with staged batches, quarantine, row-count/key/FK/hash reconciliation.
4. Migrate one read domain at a time; keep SQLite active until parity and rollback evidence pass.
5. Select and verify production ingress and origin isolation before changing client-IP trust or distributed rate limiting.
6. Select a production database provider only after comparing total cost, backup, restore, RPO/RTO, connection limits and regional/legal requirements.
7. Persist catalogue provenance and append-only approval decisions; expose only server-authorized approval and publication operations.
8. Implement CRM and versioned quotation lifecycle before full order reservation.
9. Implement transactional reservation, expiry, cancellation and release before enabling payments.
10. Implement BOM, work orders, routing and QC before claiming production lead-time or defect KPIs.
11. Expand analytics only when authoritative source data, retention rules and role scopes exist.
12. Complete restore, E2E, accessibility, performance, privacy/legal review and rollback rehearsal before commercial release.

## 6. Research and reusable engineering patterns

Research date: 2026-12-27. Findings are architectural references; no third-party source code has been copied.

- Vendure: https://github.com/vendurehq/vendure — TypeScript commerce core, extensible services/plugins, product variants, stock and admin extension points. Reuse bounded extension patterns; review GPLv3 and plugin-exception terms before code reuse. <https://github.com/vendurehq/vendure>
- Saleor: https://github.com/saleor/saleor — API-first modular commerce, webhook-driven apps and OpenTelemetry tracing. Reuse explicit API contracts and composable integration boundaries without premature service decomposition. <https://saleor.io/open-source>
- OpenTelemetry semantic conventions: https://opentelemetry.io/docs/specs/semconv/ — standard names and units for traces, metrics and logs.
- Cloudflare origin security: https://developers.cloudflare.com/fundamentals/reference/http-headers/ — authenticate the edge-to-origin path before trusting visitor-IP headers.
- Upstash rate-limit SDK: https://upstash.com/docs/redis/sdks/ratelimit-ts/gettingstarted — shared HTTP-based rate limiting; requires a Redis service, credentials and cost approval.
- Managed edge WAF/rate limiting remains a future optional ingress layer; the selected first deployment uses the owner's server firewall and Caddy, with application-level/shared rate limiting acceptance still required.

### Provider and persistence boundary

Do not trust X-Forwarded-For, Forwarded or X-Real-IP until a selected ingress authenticates the origin path and direct-origin bypass is blocked. Current SQLite rate-limit counters are local and single-instance; they do not provide distributed quotas. Do not horizontally scale the current SQLite-backed application. PostgreSQL migration, connection lifecycle, migration tooling, backups and restore tests are prerequisites for authoritative multi-instance production operation.

## 7. Project-control protocol

- GitHub issue #115 is the execution index; focused issues track individual release blockers.
- Every implementation unit uses a dedicated branch and PR.
- Every behavior change follows RED → GREEN → REFACTOR.
- Required gates: focused tests, full tests, typecheck, lint, dependency/security audit, build, route integration and container smoke tests where applicable.
- Every PR records objective, scope, paths, risk, migration/rollback, exact test evidence and residual NOT RUN/BLOCKED items.
- Progress ratios change only when remediation evidence changes; code written but not verified does not increment progress.
- Merge, production publish, payment activation, provider selection and destructive changes require explicit owner authorization. Authorization for repository work does not establish production credentials, provider configuration or deployment readiness.

## 8. Evidence sources

- Product definition: docs/PRODUCT-CHARTER.md
- Commercial workstreams: docs/COMMERCIAL-EXECUTION-PLAN.md
- Remediation evidence: docs/REMEDIATION-REGISTER.md
- Architecture sequence: docs/PROJECT-ROADMAP.md
- Deployment topology: docs/HYBRID-DEPLOYMENT-ARCHITECTURE.md, docs/SELF-HOSTED-VPS.md, docs/adr/ADR-DEPLOY-0001-self-hosted-primary.md
- Identity boundary: docs/SECURITY-IDENTITY-ARCHITECTURE.md
- Security blocker: https://github.com/metsam-mastem/Nematisport-/issues/83
- Project control: https://github.com/metsam-mastem/Nematisport-/issues/115
- Analytics integration: https://github.com/metsam-mastem/Nematisport-/pull/114
- Catalogue review integration: https://github.com/metsam-mastem/Nematisport-/pull/117
- Catalogue approval gate: https://github.com/metsam-mastem/Nematisport-/pull/118
- Project status refresh: https://github.com/metsam-mastem/Nematisport-/pull/119
- PostgreSQL migration architecture: https://github.com/metsam-mastem/Nematisport-/pull/122
- PostgreSQL runtime config: https://github.com/metsam-mastem/Nematisport-/pull/124
- PostgreSQL transaction helper: https://github.com/metsam-mastem/Nematisport-/pull/125
- PostgreSQL driver and migration dependencies: https://github.com/metsam-mastem/Nematisport-/pull/127
- PostgreSQL pool lifecycle: https://github.com/metsam-mastem/Nematisport-/pull/128
- PostgreSQL runtime integration: https://github.com/metsam-mastem/Nematisport-/pull/129
- Initial PostgreSQL schema migration: https://github.com/metsam-mastem/Nematisport-/pull/131
- Migration schema test: scripts/test-postgres-schema.mjs
- PostgreSQL decision: docs/adr/ADR-DB-0001-postgresql-driver-and-migration-strategy.md
- Persistence migration inventory: docs/PERSISTENCE-MIGRATION-INVENTORY.md


## 9. Database migration execution update — 2026-12-27

The following changes were integrated after the baseline above. Their CI evidence is repository/ephemeral-environment evidence only; it does not establish a production database migration or production deployment.

| PR | Change | Exact-head evidence | Merge commit |
|---|---|---|---|
| #136 | SQLite/PostgreSQL schema parity contract | CI 52165233916 PASS (including production Docker image and container/database-readiness smoke); PostgreSQL 15 integration 52165233911 PASS; Security 52165233924 PASS | f6feafaac958a479e0046a7a2fbe1c6a60b2317e |
| #137 | Read-only SQLite snapshot audit and manifest | CI 52166175873 PASS; PostgreSQL integration 52166175919 PASS; Security 52166176027 PASS | cb6a223c8aa3b4e872bf47a4aceae3bf664c845e |
| #138 | Read-only migration data preflight | CI 52166866099 PASS, including snapshot/preflight tests, typecheck, lint, dependency audit, Next build, protected-route integration, Compose validation, Docker image build and production-container smoke; PostgreSQL integration 52166866021 PASS; Security 52166865981 PASS | 33568587c058da5a9a8530d582383a4088c3f6ed |

### Updated database migration state

- PostgreSQL target schema and migration lifecycle: PASS in ephemeral PostgreSQL 15 CI.
- SQLite/PostgreSQL schema parity: PASS in ephemeral PostgreSQL 15 CI.
- Snapshot audit implementation: PASS in CI; no live production SQLite snapshot has been generated or inspected.
- Migration data preflight implementation: PASS in CI; no production snapshot has been preflighted.
- Restartable import/backfill, staged batches, durable checkpoints, quarantine and reconciliation: NOT RUN; next implementation work package.
- Production PostgreSQL provider/database and credentials: NOT RUN; no provider selected.
- Production data export/import, dual-write, read cutover and rollback rehearsal: NOT RUN.
- SQLite remains the active persistence mode and default selector. No production persistence switch has occurred.

### Deployment constraint

Earlier temporary managed-preview attempts encountered a provider deployment quota. This was an optional preview limitation, not a failing repository CI or Docker build. The project owner has now selected an owner-controlled Linux server as the primary target; managed preview hosting is disposable and not required for development, CI, release packaging or production.

### Next execution order

1. Implement a rehearsal-only PostgreSQL import engine using a verified immutable snapshot, dependency-ordered tables, bounded batches and durable per-table checkpoints.
2. Add idempotent resume behavior bound to the exact snapshot SHA-256; reject a changed source fingerprint for an existing run.
3. Record constraint/data rejects in a privacy-preserving quarantine ledger without raw PII; distinguish data errors from transient infrastructure failures.
4. Reconcile source/target row counts, primary-key coverage, foreign keys, line-position continuity, monetary aggregates and canonical row hashes.
5. Run the engine only against disposable PostgreSQL CI services until owner-approved staging credentials and a verified source snapshot exist.
6. Keep read-domain shadow comparison and production cutover as separate gated changes.

Research references: SQLite Online Backup API (https://www.sqlite.org/backup.html), PostgreSQL COPY (https://www.postgresql.org/docs/current/sql-copy.html), PostgreSQL transaction/savepoint behavior (https://www.postgresql.org/docs/current/tutorial-transactions.html), pgloader rejected-row handling (https://github.com/dimitri/pgloader), and the inspected checkpointed migration pattern (https://github.com/scout-off/scout-off-backend/blob/main/docs/postgres-migration.md). These are design references, not copied implementations.

## 2027-01-01 execution update — quotation workflow

**Reviewed branch head before this status update:** `2133445e8e0e590b44a2ff9ebab37a505d47e222`  
**PR:** #153 — open, mergeable at last metadata read, not merged.  
**Change scope:** versioned quotation store, protected issue/read/decision APIs, focused unit tests, API integration coverage, type declarations and DEMO sample.

- Quotation lifecycle code and tests: committed; exact-head execution NOT RUN.
- API route integration: test coverage added; exact-head execution NOT RUN.
- Last fully successful CI and CodeQL evidence belongs to earlier commit `98ad3999de1db008293c3cea442650a253f40021`; it does not validate the quotation changes.
- Latest exact-head workflow lookup returned no CI or security run.
- Latest Vercel check for the new changes is blocked by the free-plan daily deployment limit (`api-deployments-free-per-day`). The earlier READY preview predates the quotation changes and must not be treated as a preview of this latest code.
- No merge, production deployment, external payment activation or live business-data import was performed.

**Release decision:** quotation workflow remains NOT VERIFIED and must not be used for real customer offers until exact-head CI, route integration, browser review and PostgreSQL parity are completed.


## 2027-01-02 final verification and handoff — supersedes 2027-01-01 quotation status

**Verified branch head:** `ad3296b590a11361a17f2ea1df7d0b0b43678828`  
**PR:** #153 — OPEN, mergeable, NOT MERGED.  
**Branch comparison:** 141 commits ahead of `main`, 0 behind.  
**Changed files:** 68.

### Exact-head evidence

- CI run [53197480621](https://github.com/metsam-mastem/Nematisport-/actions/runs/53197480621): PASS. Unit tests, typecheck, lint, dependency audit, build, isolated protected API integration, Docker Compose validation, production Docker image build and container/database readiness smoke test all completed successfully.
- Security run [53197480597](https://github.com/metsam-mastem/Nematisport-/actions/runs/53197480597): PASS. Dependency advisory audit and CodeQL JavaScript/TypeScript completed successfully.
- PostgreSQL integration [53197480546](https://github.com/metsam-mastem/Nematisport-/actions/runs/53197480546): PASS. Migration up/idempotency, schema constraints/types, SQLite/PostgreSQL parity, rollback/reapply and runtime/transaction integration completed successfully.
- Exact-head CI, PostgreSQL and Security runs all target the same commit listed above.

### Monetary normalization status

- SQLite and PostgreSQL additive monetary schemas are implemented and verified in disposable CI environments.
- Legacy Toman values are converted to IRR minor units using exact integer multiplication by ten; legacy fields remain during compatibility.
- SQLite compatibility dual-write and reconciliation checks are covered by CI.
- This is NOT a production database migration or production data cutover.

### Remaining release gates

1. Vercel Preview for this head is blocked by the free-plan daily deployment quota. The earlier preview URL predates this head and is not valid evidence for this version.
2. Manual browser/device acceptance is NOT RUN; CI API integration and container smoke tests do not replace it.
3. Quote-to-order conversion remains disabled until order/customer/payment APIs fully consume the normalized money contract, tax/discount allocations reconcile per line, and conversion is atomic/idempotent with audit coverage.
4. Live data import, provider credentials, payment activation and production cutover are NOT RUN and require owner-approved infrastructure, backups and explicit operational approval.
5. PR merge and production deployment were not performed.

**Release assessment:** source/CI validation is PASS; preview/browser and live operational acceptance are BLOCKED/NOT RUN. Do not treat the branch as production-released.

**Handoff pointer:** see `docs/CHAT-HANDOFF-2027-01-02.md` for the resumable project state and next actions.
