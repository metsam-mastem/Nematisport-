# Audit Report — Nematisport — 2026-12-26

## Audit identity
- Repository: metsam-mastem/Nematisport-
- Baseline branch: main
- Baseline commit inspected: 0ec86cba593f062e2d9247197722f8c568abbf3e
- Audit mode: repository, source, configuration, branch and workflow inspection.
- Production readiness: BLOCKED pending remediation evidence.

## Review domains
| ID | Domain | Primary review questions |
|---|---|---|
| AUD-01 | Architecture | Boundaries, dependencies, deployment topology, maintainability |
| AUD-02 | Application security | Authentication, authorization, input boundaries, rate limits, secrets |
| AUD-03 | Code quality | Defects, testability, dependency reproducibility, dead code |
| AUD-04 | Data and commerce | Catalogue provenance, price, stock, order/payment integrity |
| AUD-05 | Operations | CI/CD, backups, restore, observability, release policy |
| AUD-06 | Product and UX | RTL/LTR, mobile, accessibility, customer workflows |

## Findings
1. SEC-02 High — rate limiting requires a verified trusted-proxy policy and direct-origin protection.
2. SEC-03 High — production identity lifecycle and resource-level authorization are incomplete.
3. REL-01 High — lockfile and deterministic install were verified on PR #35 by CI run 273.
4. REL-02 Medium — release workflow is restricted to approved refs and requires deterministic dependency installation.
5. DATA-01 High — Telegram media/posts are provenance inputs, not verified product, price, stock or usage-right evidence.
6. OPS-01 High — automated disposable database tests exist; hosted recovery drill is not evidenced.
7. PAY-01 High — reservation, payment callbacks, replay protection and settlement reconciliation are incomplete; payment remains disabled.
8. QA-01 Medium — complete browser and RTL/LTR device acceptance is not evidenced.
9. PROD-01 High — manufacturing and print work-order traceability is incomplete.
10. LEGAL-01 High — jurisdiction-specific customer policies require approval.

## Positive controls observed
- Checkout prices are calculated from server-side catalogue records.
- Database mutations use explicit transactions.
- Idempotency keys are bound to request fingerprints.
- Public checkout request mode does not reserve stock.
- Payment routes fail closed.
- Persistent data and secrets are expected to remain outside Git.

## Evidence boundary
This report records repository inspection and referenced CI evidence. It does not claim penetration testing, production deployment, hosted restore drills, browser E2E, physical-device acceptance or commercial readiness.

## Required next actions
Follow docs/COMMERCIAL-EXECUTION-PLAN.md in priority order. Every change must use a separate branch and PR, include tests and evidence, and remain subject to owner-controlled integration.
