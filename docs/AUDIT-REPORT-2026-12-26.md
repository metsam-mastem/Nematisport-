# Audit Report — Nematisport — 2026-12-26

## Audit identity
- Repository: metsam-mastem/Nematisport-
- Baseline branch: main
- Baseline commit: 0ec86cba593f062e2d9247197722f8c568abbf3e
- Audit mode: GitHub repository inspection, static source/config review and architecture assessment.
- Initial static audit: completed. CI execution evidence: runs 187 and 218; penetration tests, browser E2E and real-device tests remain NOT RUN.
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
3. REL-01 High — a tracked package-lock.json is now committed on PR #35; standard CI run 251 verified npm ci and the full test/build gate. This closes dependency reproducibility on the PR branch, subject to review before merge.
4. REL-02 Medium — release workflow branch and manual-dispatch gates are now restricted to approved refs; release packaging requires `npm ci`.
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


## CI evidence update — 2026-12-26
- Workflow run: `51886911655` (run 187), commit `34f66253169e114e43e2b9fcd54a15db1957f834` — overall PASS.
- Unit tests: 29 passed, 0 failed.
- Typecheck: PASS (`tsc --noEmit`).
- Lint: PASS with 10 warnings and 0 errors; warnings include 8 `<img>` optimization warnings and 2 unused imports in `components/landing.tsx`.
- Dependency audit: PASS; 0 vulnerabilities reported at the configured high-severity threshold.
- Production build: PASS; Next.js generated 44 static pages and compiled dynamic commerce routes.
- SQLite backup/restore integration script: PASS in CI only; no physical Android or hosted restore drill was performed.
- Dependency install: `npm install` fallback was used because `package-lock.json` is missing. REL-01 remains open.
- Vercel preview status checks: PASS. No production deployment was authorized.
- AI removal: branch path/content scans and successful production build support closure of AI-REM-01. Historical branches and policy/audit references remain intentionally preserved.
- CI is not evidence for penetration testing, Playwright journeys, RBAC completeness, trusted-proxy enforcement, Telegram catalogue verification, payment qualification, legal approval or commercial readiness.

## Parallel implementation update — 2026-12-26
- Added an AI-free runtime regression script and wired it into the npm scripts and CI workflow.
- Removed stale `llama.cpp` / Qwen installation language from the release artifact manifest.
- Updated delivery and security audit records to reflect the AI-free runtime and release-trigger remediation.
- GitHub Actions run 218 (`51889149004`) on latest PR head `ce8393b944ef8deac8fb927e884983377fc6f4ef` completed successfully; the `Verify AI-free active runtime boundary` step passed.

## Preview smoke-test evidence — 2026-12-26
- Vercel Preview deployment `dpl_8qhdxQsy1kDYMFVqvTdPjGVzHq92` for commit `9b3b0ee55a96fdc34ef6ea460f78464e5e5b08d4` reached READY.
- Read-only rendered-page checks succeeded for Persian/English home, store, product detail and checkout routes.
- Removed `/studio` and `/en/studio` routes returned HTTP 404.
- Product references correctly communicate unverified current price/stock; no unverified items are presented as active purchasable variants.
- Checkout was observed empty; no POST, payment, admin authentication, Playwright or device test was executed.
- The preview commit precedes only documentation-only commits; application source was unchanged afterward. The final PR head still requires CI verification for the newly added AI-free regression gate.


## Latest PR-head verification — 2026-12-26
- Commit: `ce8393b944ef8deac8fb927e884983377fc6f4ef`.
- GitHub Actions run 218 (`51889149004`): overall success. The `verify` job completed dependency installation, dependency advisory report, AI-free runtime boundary check, SQLite backup/restore integration script, unit tests, typecheck, lint, high-severity dependency audit and production build.
- CI dependency installation used `npm install` because `package-lock.json` is absent; REL-01 remains open. Release packaging requires `npm ci` and is intentionally blocked until the lockfile is reviewed and committed.
- Vercel Preview deployment `dpl_BRd9vtU6sGXhQXtmRX1K7Bz4Fxfw` for this exact commit reached READY; Vercel status contexts report success.
- CI success is not evidence of trusted-proxy enforcement, admin RBAC, verified catalogue provenance, payment qualification, physical restore, Playwright/device acceptance or legal approval.

## Commerce integrity finding — COM-01
- Source review identified that the existing idempotency lookup returned a previous order/request solely by key, without checking whether a retry carried the same business payload.
- CI run 227 reproduced the issue: the new test expected `idempotency_key_payload_mismatch`, but the implementation returned the existing order instead (expected RED).
- The PR #35 branch now computes and stores a SHA-256 fingerprint over normalized customer/contact fields and a deterministic variant/quantity list. Reuse with a changed payload is rejected; old rows lacking a fingerprint fail closed as unverifiable. The SQLite schema change is additive.
- Regression coverage includes order mismatch, cart-request mismatch, same-payload retry, inventory non-duplication, and migration from the previous schema.
- GREEN verification: CI run 235 (`51890034202`) passed on code commit `12a45b6e98225eecf371f42b37c8c7cdb1c7f011`, including tests, typecheck, lint, npm audit and production build. The migration test covers the prior schema shape. This change has not been applied to production data; a disposable-copy drill remains required before deployment.


## REL-01 verification — 2026-12-26
- `package-lock.json` was generated using Node.js 22 / npm in GitHub Actions, then committed to the PR #35 branch.
- CI run 251 (`51890612908`) on commit `9bb59d14f6b5d1342896e34e5916a2311326b05a` passed the full verify job. Logs confirm the standard dependency-install step selected `npm ci`; tests, typecheck, lint, npm audit and production build all passed.
- Lockfile metadata: version 3; 363 package entries; 193,309 bytes.
- REL-01 is PASS for the reviewed PR branch. No merge or release has been performed.

- Follow-up confirmation: CI run 258 (`51890811850`) on PR #35 head `eeea5cb6538fc012cade0aee5af957f28519d36e` also passed the full verify job with `npm ci`; lockfile candidate generation and clean-install validation passed without changing the committed lockfile.
