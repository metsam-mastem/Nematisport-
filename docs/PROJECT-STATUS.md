# Project Status and Execution Control — Nematisport

**Document ID:** NMS-STATUS-001  
**Version:** 1.7.0  
**As of:** 2026-12-27  
**Control issue:** https://github.com/metsam-mastem/Nematisport-/issues/115  
**Baseline:** main @ 6948ef6ce7adb5f867b11824561661efecd0653d

## 1. Status summary

- Product: Persian-first bilingual commerce and operations platform for sports/combat apparel, custom production and commercial printing.
- Application stack: Next.js 15, React 19 and TypeScript. The current repository includes SQLite persistence; hosted PostgreSQL migration remains a separate required architecture workstream before authoritative multi-user production operation.
- Production topology: NOT RUN. Vercel is evidenced as preview only. Railway and self-hosted VPS remain candidates, not verified active production providers.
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
| #117 | Protected read-only catalogue source review | MERGED; CI run 52149126795 PASS; security run 52149126924 PASS; commit aa2d6366170097a74183d8f474225f4aa6c2edca |
| #116 | Project status and execution tracking | MERGED; CI run 52148968289 PASS; security run 52148968156 PASS; commit 6af7d70c7654bcce5ac4cb367ef40f47916212e7 |
| #114 | Read-only commerce analytics dashboard | MERGED; CI run 52148249565 PASS; security run 52148249613 PASS; commit bdecefb19ae698d436fa929c79e3a844e5108632 |
| #118 | Evidence-based catalogue approval evaluator | MERGED; CI run 52150106767 PASS including production image and container smoke; security run 52150106836 PASS; commit 264d7879bb112be9999f550cf8a357cc9ccfe3bc |
| #122 | PostgreSQL migration architecture and SQLite inventory | MERGED; CI run 52151182900 PASS; security run 52151182837 PASS; commit 25bcb3d6a36efc152e49a562672f888aee8dbd68 |
| #124 | PostgreSQL runtime configuration contract | MERGED; CI run 52151577184 PASS including Docker image and production container/database smoke; security run 52151577185 PASS; commit 0704f178ef522df3b8c7a615321d37d88cc44f46 |
| #125 | PostgreSQL transaction lifecycle helper | MERGED; CI run 52151957836 PASS including Docker image and production container/database smoke; security run 52151957948 PASS; commit 91b0573bd2dc8f3f282ad323eb35832c1f2d3ef9 |
| #119 | Project status refresh after verified integrations | MERGED; CI run 52150446000 PASS; security run 52150445961 PASS; commit 00a24858241fa1de453dcf83c6f70c0ea7805842 |

### Active change

| Item | Status | Evidence |
|---|---|---|
| PR #118 test-only RED | PASS as TDD evidence | CI run 52149946599 failed at test execution because the evaluator module was absent; this was the intended RED state |
| PR #118 full CI | PASS | CI run 52150106767: tests, typecheck, lint, dependency audit, build, protected-route integration, Docker image build and production container/database smoke all passed |
| PR #118 security | PASS | Security run 52150106836: dependency audit and CodeQL passed |
| SEC-02 issue #83 | BLOCKED | Trusted production ingress, origin isolation and distributed client rate limiting are not verified |
| Project control issue #115 | PASS | https://github.com/metsam-mastem/Nematisport-/issues/115 |

PR #118 is merged and adds a pure evaluator, type declarations, ten acceptance tests and a catalogue approval contract. It does not persist approval decisions, add privileged approval APIs, mutate product data or publish products. Catalogue provenance and approval are therefore not complete.

### PostgreSQL schema and runtime integration

| Item | Status | Evidence |
|---|---|---|
| PR #127 — pinned driver/migration dependencies | PASS | CI 52152950508 and Security 52152950512 PASS; package-lock generated and audited |
| PR #128 — process-scoped pool lifecycle | PASS | CI 52153043450 and Security 52153043493 PASS |
| PR #129 — actual pg.Pool runtime | PASS | CI 52153582651 and Security 52153582499 PASS |
| PostgreSQL 15 service integration | PASS | Run 52153582482: actual connection, transaction commit, forced rollback, pool stats; output confirms PostgreSQL major 15, one idle connection and zero waiters |
| PR #131 — initial PostgreSQL schema | PASS | MERGED as `6948ef6ce7adb5f867b11824561661efecd0653d`; CI 52154607250 PASS; Security 52154607196 PASS; PostgreSQL integration 52154607205 PASS |
| Schema up/down/idempotent reapply | PASS | PostgreSQL integration 52154607205: 10 tables, schema absent after down, successful reapply |
| Schema constraints/types | PASS | PostgreSQL integration 52154607205: BIGINT money, TIMESTAMPTZ, JSONB, FK, unique, amount, quantity and line-position checks |
| Business repository cutover | NOT RUN | Storefront and all operational routes still use SQLite |

PR #129 and PR #131 are merged. The actual PostgreSQL driver/runtime and the initial ten-table schema are verified against an ephemeral PostgreSQL 15 CI service. No hosted database, provider credentials, production data import or production persistence switch exists.

### Active database transaction implementation

| Item | Status | Evidence |
|---|---|---|
| PR #125 test-only RED | PASS as TDD evidence | CI run 52151866892 failed at test import because the transaction helper module was absent; expected RED state |
| PR #125 full CI | PASS | CI run 52151957836: tests, typecheck, lint, dependency audit, build, protected-route integration, Docker image build and production container/database smoke all passed |
| PR #125 Security | PASS | Security run 52151957948: dependency advisory audit and CodeQL passed |

### Current database migration decision

- ADR-DB-0001 selects `pg` + `node-pg-migrate`, direct parameterized SQL, bounded process-local connection pools and a separate migration job; this is an implementation decision, not a provider selection: `docs/adr/ADR-DB-0001-postgresql-driver-and-migration-strategy.md`.
- `docs/PERSISTENCE-MIGRATION-INVENTORY.md` maps the ten SQLite tables, constraints, indexes, type conversions and migration risks. Static source inventory is PASS; live database inventory and data migration remain NOT RUN.
- PR #124 added `lib/postgres-config.mjs` and 12 tests: strict PostgreSQL URL/TLS/production-credential validation and bounded pool/timeouts.
- PR #127 pinned `pg@8.23.1`, `node-pg-migrate@9.0.1`, `@types/pg@8.23.1`, lockfile and `db:migrate` script.
- PR #128 added the process-scoped Pool lifecycle, sanitized idle-client error metadata, graceful shutdown and safe pressure counters.
- PR #129 connected the actual `pg.Pool` and added a dedicated ephemeral PostgreSQL 15 integration workflow. The integration confirms a real query, transaction commit/rollback and pool pressure metrics.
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

## 3. Workstream status

Statuses are restricted to PASS, FAIL, NOT RUN and BLOCKED. PASS requires linked acceptance evidence, not code presence alone.

| ID | Workstream | Status | Exit condition |
|---|---|---|---|
| WS-00 | Repository stabilization and PR reconciliation | PASS | PRs #114, #116, #117, #118, #119, #122, #124, #125, #127, #128, #129 and #131 integrated with successful CI/security evidence |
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

1. Complete static schema parity review against every SQLite initializer/additive migration and correct any source/target drift.
2. Implement an asynchronous PostgreSQL catalogue read repository and compare its output with the existing SQLite projection on identical fixtures.
3. Add a strict, explicit persistence-mode selector: PostgreSQL mode must fail closed on missing configuration/connection; SQLite remains the default until an approved staging cutover.
4. Add deterministic SQLite export and staging import only after repository contracts and data reconciliation checks exist.
4. Select and verify production ingress and origin isolation before changing client-IP trust or distributed rate limiting.
5. Establish hosted PostgreSQL and migration/rollback conventions before adding authoritative multi-user approval, inventory and order records.
6. Persist catalogue provenance and append-only approval decisions; expose only server-authorized approval and publication operations.
7. Implement CRM and versioned quotation lifecycle before full order reservation.
8. Implement transactional reservation, expiry, cancellation and release before enabling payments.
9. Implement BOM, work orders, routing and QC before claiming production lead-time or defect KPIs.
10. Expand analytics only when authoritative source data, retention rules and role scopes exist.
11. Complete restore, E2E, accessibility, performance, privacy/legal review and rollback rehearsal before commercial release.

## 6. Research and reusable engineering patterns

Research date: 2026-12-27. Findings are architectural references; no third-party source code has been copied.

- Vendure: https://github.com/vendurehq/vendure — TypeScript commerce core, extensible services/plugins, product variants, stock and admin extension points. Reuse bounded extension patterns; review GPLv3 and plugin-exception terms before code reuse. <https://github.com/vendurehq/vendure>
- Saleor: https://github.com/saleor/saleor — API-first modular commerce, webhook-driven apps and OpenTelemetry tracing. Reuse explicit API contracts and composable integration boundaries without premature service decomposition. <https://saleor.io/open-source>
- OpenTelemetry semantic conventions: https://opentelemetry.io/docs/specs/semconv/ — standard names and units for traces, metrics and logs.
- Cloudflare origin security: https://developers.cloudflare.com/fundamentals/reference/http-headers/ — authenticate the edge-to-origin path before trusting visitor-IP headers.
- Upstash rate-limit SDK: https://upstash.com/docs/redis/sdks/ratelimit-ts/gettingstarted — shared HTTP-based rate limiting; requires a Redis service, credentials and cost approval.
- Vercel WAF rate limiting: https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting — useful only if Vercel is selected as the production ingress; current evidence identifies Vercel as preview-only.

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
- Deployment topology: docs/HYBRID-DEPLOYMENT-ARCHITECTURE.md, docs/RAILWAY_DEPLOYMENT.md, docs/SELF-HOSTED-VPS.md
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
- Initial PostgreSQL schema: https://github.com/metsam-mastem/Nematisport-/pull/131
- PostgreSQL decision: docs/adr/ADR-DB-0001-postgresql-driver-and-migration-strategy.md
- Persistence migration inventory: docs/PERSISTENCE-MIGRATION-INVENTORY.md
