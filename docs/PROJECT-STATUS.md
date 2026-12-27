# Project Status and Execution Control — Nematisport

**Document ID:** NMS-STATUS-001  
**Version:** 1.0.0  
**As of:** 2026-12-27  
**Control issue:** https://github.com/metsam-mastem/Nematisport-/issues/115  
**Baseline:** `main` @ `a7792d26cb5d304d076b931c4bb80f6448b76441`

## 1. Status summary

- Product: Persian-first bilingual commerce and operations platform for sports/combat apparel, custom production and commercial printing.
- Architecture: Next.js 15 / React 19 / TypeScript; server-side SQLite persistence; one active production application instance while SQLite remains authoritative.
- Current production topology: NOT RUN / not verified. Vercel is preview-only; Railway and self-hosted VPS are documented candidates, not confirmed active production providers.
- Commercial release: BLOCKED by unresolved security, data provenance, backup/restore, payment, quality, manufacturing and legal gates.
- Owner control: no merge to `main`, production publish, provider selection, payment activation or destructive data change without explicit approval.

## 2. Evidence-based progress

### Remediation closure

The current remediation register contains 12 findings. Three are marked PASS: COM-01, REL-01 and REL-02.

```text
Release-remediation closure: [███░░░░░░░] 25% (3 / 12)
PASS: 3 | PARTIAL: 1 | IN PROGRESS: 1 | unresolved: 7
```

This percentage measures only the closure ratio of the remediation register. It is not a weighted estimate of all product functionality or total project completion. A weighted product-progress percentage is NOT RUN until workstream weights and acceptance evidence are agreed.

### Active delivery evidence

| Item | Status | Evidence |
|---|---|---|
| PR #114 analytics implementation | BLOCKED pending owner integration decision | https://github.com/metsam-mastem/Nematisport-/pull/114 |
| PR #114 CI run 459 (head `bf7c3fc`) | PASS | 141/141 unit tests; typecheck, lint, high-severity audit, build, protected-route integration, Compose validation, Docker build and production-container health smoke test |
| PR #114 Security run 202 | PASS | Dependency advisory audit and CodeQL |
| PR #114 push CI run 458 | PASS | Same head and full CI suite |
| PR #114 Vercel deployment check | PASS | Preview only; not production evidence |
| PR #116 project-control PR | BLOCKED pending owner integration decision | CI run 455 and Security run 200 passed on its current head; PR remains unmerged |
| PR #117 catalogue-review PR | BLOCKED pending CI | Read-only review queue implementation committed; initial TDD RED confirmed missing module; latest head CI is running |
| SEC-02 issue #83 | BLOCKED | Reopened because the previous closed state had no acceptance evidence and contradicted current architecture/runbooks |
| Project control issue #115 | PASS | https://github.com/metsam-mastem/Nematisport-/issues/115 |

PR #114 is not merged. Its latest CI/security checks passed on head `bf7c3fc97372fec03aa6895d062442febd367049`. The regression test first failed on the test-only commit, then passed after filtering production states by `COALESCE(production_updated_at, created_at)`. The preview deployment does not qualify production topology or persistence.

## 3. Workstream board

Statuses are restricted to PASS, FAIL, NOT RUN and BLOCKED. "PASS" requires linked acceptance evidence, not merely code presence.

| ID | Workstream | Status | Current exit condition |
|---|---|---|---|
| WS-00 | Repository stabilization and PR reconciliation | BLOCKED | PR #114 reviewed and integrated only after owner decision; no unresolved required checks |
| WS-01 | Hosting topology, ingress, durable storage and recovery | BLOCKED | Select production runtime; verify ingress, origin isolation, persistent storage and restore |
| WS-02 | Catalogue provenance and approval | NOT RUN | Product identity, SKU/variant, price, stock and media-rights approval flow |
| WS-03 | Identity, MFA/recovery and scoped authorization | BLOCKED | Complete API authorization inventory, MFA/recovery policy and live OIDC staging |
| WS-04 | CRM, enquiry and quotation lifecycle | NOT RUN | Traceable enquiry → assignment → quote version → approval → customer response |
| WS-05 | Order and inventory state machine | BLOCKED | Atomic reservation, expiry, cancellation, release, idempotency and concurrency tests |
| WS-06 | Payment, ledger, fulfilment and returns | BLOCKED | Signed callbacks, replay defense, reconciliation, refund and delivery evidence |
| WS-07 | Manufacturing and print operations | NOT RUN | BOM, routing, work orders, prepress, QC, defects/rework and subcontracting traceability |
| WS-08 | Customer support and after-sales | NOT RUN | Consent-aware communication, cases, returns and resolution ownership |
| WS-09 | Reliability, security, accessibility and E2E | BLOCKED | Hosted restore, route-level E2E, RTL/LTR device tests, performance and rollback |
| WS-10 | Analytics, reporting and observability | BLOCKED | First analytics slice in PR #114; advanced KPI contracts, role scopes, exports, alerts and telemetry remain |
| WS-11 | Commercial release and rollback | BLOCKED | Legal approval, verified catalogue/capacity, support process, release sign-off and rollback evidence |

## 4. Dependency-based delivery schedule

Planning estimate only. Start: 2026-12-28. Baseline finish: 2027-02-24. Calendar: Monday–Friday, excluding 2027-01-01. Dependency-based schedule: 42 working days. Add a 5–9 working-day contingency buffer; the buffered planning window is approximately 2027-03-03 to 2027-03-09. Re-estimate when hosting/provider decisions, owner approvals or implementation evidence change.

A three-point PERT estimate for the 13 work packages gives 51.67 expected working days if performed sequentially, with an 80% planning estimate of 54.38 days and a likely range of 48.4–54.9 days. The dependency schedule is shorter because SEC-02 and SEC-03 run in parallel with catalogue/commerce work. These are planning estimates, not measured velocity or a delivery commitment.

| Sequence | Work package | Planned days | Planned window |
|---:|---|---:|---|
| 1 | PR #114 review and owner integration decision | 2 | 2026-12-28 – 2026-12-29 |
| 2 | Project control baseline and evidence dashboard | 2 | 2026-12-30 – 2026-12-31 |
| 3 | SEC-02 ingress and production topology verification | 3 | 2027-01-04 – 2027-01-06 |
| 4 | SEC-02 edge/application limiting and regression tests | 4 | 2027-01-07 – 2027-01-12 |
| 5 | SEC-03 authorization inventory, MFA/recovery and OIDC staging | 6 | 2027-01-04 – 2027-01-11 |
| 6 | Catalogue provenance and approval workflow | 5 | 2027-01-04 – 2027-01-08 |
| 7 | CRM enquiry and quotation lifecycle | 6 | 2027-01-11 – 2027-01-18 |
| 8 | Order and inventory reservation state machine | 6 | 2027-01-19 – 2027-01-26 |
| 9 | Manufacturing and print work-order traceability | 7 | 2027-01-27 – 2027-02-04 |
| 10 | Payment and fulfilment qualification | 6 | 2027-01-27 – 2027-02-03 |
| 11 | Analytics and observability expansion | 5 | 2027-02-05 – 2027-02-11 |
| 12 | E2E, restore, accessibility, performance and legal acceptance | 6 | 2027-02-12 – 2027-02-19 |
| 13 | Commercial release gate and rollback rehearsal | 3 | 2027-02-22 – 2027-02-24 |

Critical path: PR #114 decision → project control → catalogue approval → CRM/quotation → order/inventory state machine → manufacturing/print traceability → analytics/observability → E2E/restore/legal acceptance → release gate.

## 5. Next execution queue

1. Close the PR #114 review/integration decision; keep main unchanged until approval.
2. Keep SEC-02 open until actual production ingress and origin path are selected and evidenced.
3. Complete PR #117's read-only catalogue review queue, then implement persistent provenance and seller-approval workflow before importing unverified source posts or publishing purchasable items.
4. Implement quotation workflow before enabling full order reservation.
5. Implement reservation and order transitions before payment integration.
6. Implement manufacturing/print traceability before claiming production lead-time or defect KPIs.
7. Expand analytics only when authoritative source data and role scopes exist.
8. Complete restore, route E2E and legal acceptance before commercial release.

## 6. Research and reusable engineering patterns

Research date: 2026-12-27. Findings are architectural references; no third-party source code has been copied into this repository.

- Vendure source: https://github.com/vendurehq/vendure — TypeScript commerce core, stable plugin/service extension points, catalogue/order/stock/payment primitives and extensible admin dashboard. Reuse the bounded-extension principle; do not import a new commerce engine into the current modular monolith without an ADR and migration case. Review its GPLv3 licensing before any code reuse.
- Saleor source: https://github.com/saleor/saleor — API-first extensions and independently deployed apps. Reuse explicit API contracts and independent integration boundaries only where the current product needs them; avoid premature service decomposition.
- Saleor tracing implementation: https://github.com/saleor/saleor/blob/main/saleor/core/telemetry/trace.py — tracing abstraction around OpenTelemetry. Reference for provider-neutral telemetry interfaces.
- OpenTelemetry semantic conventions: https://opentelemetry.io/docs/specs/semconv/ — standard names/units for traces, metrics and logs; adopt conventions instead of custom, incompatible labels.
- Vercel WAF rate limiting: https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting — per-region counters and plan-specific rule limits. Vercel is preview-only in the current deployment architecture, so it is not the selected production ingress.
- Cloudflare origin security: https://developers.cloudflare.com/fundamentals/reference/http-headers/ — authenticate the Cloudflare-to-origin connection before trusting visitor-IP headers; mTLS or Cloudflare Tunnel are documented approaches.
- Upstash rate-limit SDK: https://upstash.com/docs/redis/sdks/ratelimit-ts/gettingstarted — HTTP-based shared limiter suitable for serverless/distributed deployments, but requires a Redis service and secret configuration.

### Provider decision boundary

Do not change the application to trust `X-Forwarded-For`, `Forwarded` or `X-Real-IP`. The current public handlers intentionally use a fixed `single-instance` key, and the SQLite counters are local to the one database instance. This is safe against spoofed client-IP identity but creates a coarse shared quota and is not distributed.

The current hybrid architecture states that Vercel is for preview only; production runtime candidates are Railway or a self-hosted VPS. Therefore:
- Do not use Vercel WAF as the production rate-limit solution unless the production topology is formally changed.
- For a self-hosted VPS, prefer an authenticated edge/reverse-proxy boundary plus origin network restriction; only then consume a canonical client-IP value.
- For a managed runtime, verify its documented ingress contract and direct-origin restrictions first.
- Add a shared Redis limiter only if edge limiting is insufficient and the service/cost/credentials are explicitly approved.
- Keep one active application instance while SQLite remains the system of record.

## 7. Project-control protocol

- GitHub issue #115 is the execution index; focused issues track individual release blockers.
- Every implementation unit uses a dedicated branch and PR.
- Every behavior change follows RED → GREEN → REFACTOR.
- Required gates: focused tests, full tests, typecheck, lint, dependency/security audit, build, route integration and container smoke tests where applicable.
- Every PR records objective, scope, paths, risk, migration/rollback, exact test evidence and residual NOT RUN/BLOCKED items.
- The status board changes only when evidence changes; do not increment percentages for code written but not verified.
- No merge, production publish, payment activation, provider selection or destructive change without owner approval.

## 8. Evidence sources

- Repository instructions: `AGENTS.md`
- Commercial workstreams: `docs/COMMERCIAL-EXECUTION-PLAN.md`
- Remediation evidence: `docs/REMEDIATION-REGISTER.md`
- Architecture sequence: `docs/PROJECT-ROADMAP.md`
- Deployment topology: `docs/HYBRID-DEPLOYMENT-ARCHITECTURE.md`, `docs/RAILWAY_DEPLOYMENT.md`, `docs/SELF-HOSTED-VPS.md`
- Identity boundary: `docs/SECURITY-IDENTITY-ARCHITECTURE.md`
- Security issue: https://github.com/metsam-mastem/Nematisport-/issues/83
- Project control: https://github.com/metsam-mastem/Nematisport-/issues/115
- Analytics PR: https://github.com/metsam-mastem/Nematisport-/pull/114
