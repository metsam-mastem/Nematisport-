# Audit Report — Nematisport — 2026-12-26

## Audit identity
- Repository: metsam-mastem/Nematisport-
- Baseline branch: main
- Baseline commit: 0ec86cba593f062e2d9247197722f8c568abbf3e
- Audit mode: GitHub repository inspection, static source/config review and architecture assessment.
- Execution tests / penetration tests: NOT RUN.
- Production readiness: BLOCKED pending remediation evidence.

## Commission workstreams
| ID | Domain | Primary review questions |
|---|---|---|
| AUD-01 | Architecture | Boundaries, dependencies, deployment topology, maintainability |
| AUD-02 | Application security | Authentication, authorization, input boundaries, rate limits, secrets |
| AUD-03 | Code quality | Defects, testability, dependency reproducibility, dead code |
| AUD-04 | Data and commerce | Catalogue provenance, price, stock, order/payment integrity |
| AUD-05 | Operations | CI/CD, backups, restore, observability, release policy |
| AUD-06 | Product and UX | RTL/LTR, mobile, PWA, customer workflows |

## Findings
1. SEC-02 High — rate limiting trusts forwarded IP headers unless a trusted proxy overwrites them and direct-origin access is blocked.
2. SEC-03 High — authenticated administration and RBAC are not yet available.
3. REL-01 High — no tracked package-lock.json was observed; workflows use npm install.
4. REL-02 Medium — release workflow includes a feature-branch trigger.
5. DATA-01 High — Telegram media/posts are provenance inputs, not verified product, price, stock or usage-right evidence.
6. OPS-01 High — backup/restore scripts exist, but target-device recovery drill is not evidenced.
7. PAY-01 High — order reservation, payment callbacks, replay protection and settlement reconciliation are incomplete; payment must remain disabled.
8. QA-01 Medium — complete Playwright critical-journey coverage is not evidenced.
9. AI-REM-01 Medium — user-directed removal of AI Studio and model runtime is required; see cleanup PR and residual-reference scan.

## Positive controls observed
- Checkout prices are calculated from server-side SQLite catalogue records.
- Database mutations use explicit SQLite transactions.
- Idempotency keys are unique for relevant commerce records.
- Public checkout request mode does not reserve stock.
- Payment routes fail closed in local-only mode.
- Local database and secrets are expected to remain outside Git.

## Evidence boundary
This report records static observations only. It does not claim that tests, builds, penetration testing, real-device tests or restore drills have passed. Use the status in the remediation register as the source of truth for closure.

## Required next actions
Follow docs/COMMERCIAL-EXECUTION-PLAN.md in priority order. Every change must follow AGENTS.md, use a separate branch and PR, include tests and evidence, and remain unmerged until owner approval.
