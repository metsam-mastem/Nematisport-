# Remediation Register — Nematisport

| ID | Severity | Finding / gap | Required action | Acceptance evidence | Status |
|---|---|---|---|---|---|
| AI-REM-01 | Medium | Embedded AI Studio and local inference created unwanted complexity and security surface | Remove all active AI UI, routes, model setup, prompts, tests and docs | CI run 187 build; branch tree/path scan; 16-file active-runtime scan; Vercel Preview READY; `/studio` and `/en/studio` return 404 | PASS |
| AI-REG-01 | Medium | Future changes could reintroduce AI runtime dependencies or routes | Enforce `npm run check:ai-free` in CI | GitHub Actions run 218 on final PR head; step `Verify AI-free active runtime boundary` completed successfully | PASS |
| SEC-02 | High | Forwarded IP headers may be spoofed | Enforce trusted proxy and block direct-origin bypass | Spoofed-header integration tests | NOT RUN |
| COM-01 | High | An existing idempotency key could be reused with a different order payload and silently return the prior order | Bind each idempotency key to a canonical SHA-256 request fingerprint; reject mismatches and unverifiable legacy records | RED in CI 227; GREEN in CI 235 on commit `12a45b6`; tests, typecheck, lint, npm audit and build PASS; additive migration test PASS | PASS |
| SEC-03 | High | Admin authentication and RBAC are absent | Implement identity, sessions, roles and server authorization | Permission matrix and abuse tests | NOT RUN |
| REL-01 | High | No package-lock.json | Generate and review lockfile; use npm ci | Lockfile committed on PR branch; candidate `npm ci` PASS; standard CI run 251 used `npm ci` and full verify PASS | PASS |
| REL-02 | Medium | Release workflow had a feature branch trigger and manual dispatch was not branch-gated | Restrict packaging to `main` or `v*` tags; require deterministic dependency installation | Static review of workflow conditions, `npm ci` gate and successful Vercel preview build | PASS |
| DATA-01 | High | Telegram data is not verified commercial data | Add provenance and human approval workflow | Approved product sample set | NOT RUN |
| OPS-01 | High | Real backup/restore drill not evidenced | Execute Android and hosted restore drills | Integrity report and RPO/RTO evidence | NOT RUN |
| PAY-01 | High | Payment lifecycle is incomplete | Keep disabled until signed callbacks and reconciliation pass | Provider sandbox evidence | BLOCKED |
| QA-01 | Medium | Complete browser E2E coverage not evidenced | Add Playwright critical journeys | CI browser reports | NOT RUN |
| PROD-01 | High | Manufacturing/print work orders not fully traceable | Implement BOM, routing, QC and subcontracting | Apparel and print traceability tests | NOT RUN |
| LEGAL-01 | High | Jurisdiction-specific customer policies need approval | Approve privacy, terms, returns, shipping and retention | Owner/legal approval | NOT RUN |

## Severity definitions
- Critical: immediate compromise, irreversible data loss or direct financial harm.
- High: release-blocking security, data-integrity or commercial workflow failure.
- Medium: material reliability, usability or maintainability gap.
- Low: limited impact with a documented workaround.

## Closure rules
A finding is closed only when its acceptance evidence is linked and independently reviewed. A code change alone does not close a finding. Do not convert NOT RUN to PASS based on static inspection.


## Evidence update — 2026-12-26 / CI runs 187 and 218
- Commit: `34f66253169e114e43e2b9fcd54a15db1957f834`.
- GitHub Actions CI run 187: PASS; test suite 29/29, TypeScript typecheck PASS, ESLint PASS with 10 warnings (0 errors), `npm audit --audit-level=high` PASS with 0 vulnerabilities, production build PASS.
- SQLite backup/restore integration script: PASS in CI; this is not a physical-device or hosted restore drill, so OPS-01 remains NOT RUN.
- Dependency installation used `npm install` fallback because `package-lock.json` is absent; REL-01 remains NOT RUN.
- Vercel deployment checks: PASS. This is a preview check, not authorization for production release.
- Remaining high-severity findings remain open; see statuses above. CI success does not close security, catalogue, payment, device recovery or end-to-end coverage findings.

- REL-02 follow-up: feature-branch release trigger removed in commit `c0b2beebf2ed5997f09a1323bec99c4ff0ca38b0`; manual dispatch remains available to an authorized operator, and tag-triggered publication remains limited to `v*` tags.

## AI-free regression gate
- Added `scripts/check-ai-free.sh` and `npm run check:ai-free`.
- CI invokes the check before database and application tests.
- The scan targets active runtime, Termux scripts, PWA assets, package manifest, environment template and release manifest; historical audit/migration records are intentionally excluded.
- Shell syntax validation and positive/negative fixture tests: PASS in an isolated temporary fixture.
- Static inspection of 16 high-value runtime/configuration files at commit `373b910cd872c30a2f9319c388da0cd621a71fcb`: no forbidden markers found.
- GitHub Actions run 218 (`51889149004`) on commit `ce8393b944ef8deac8fb927e884983377fc6f4ef`: the actual repository CI step `Verify AI-free active runtime boundary` completed successfully. AI-REG-01 is PASS.

- Release workflow hardening: release job now requires `npm ci` and is gated to `main` or version tags (`v*`). This intentionally blocks artifact packaging until REL-01 supplies a committed lockfile.
- Static active-runtime scan of 16 high-value source/configuration files at commit `373b910cd872c30a2f9319c388da0cd621a71fcb` found no AI integration markers; the new CI regression script still requires execution.

## Preview smoke-test evidence — 2026-12-26
- Preview deployment: `dpl_8qhdxQsy1kDYMFVqvTdPjGVzHq92`, commit `9b3b0ee55a96fdc34ef6ea460f78464e5e5b08d4`, state READY.
- GET smoke checks returned rendered content for `/`, `/en`, `/store`, `/en/store`, `/products/35`, `/en/products/35` and `/checkout`.
- `/studio` and `/en/studio` returned HTTP 404 as expected.
- Checkout was observed in the empty-cart state; no POST, payment, authentication or browser interaction was executed.
- This preview predates documentation-only commits `aaa533851fd57ea4152ad14f4801a601347acefc` and `b61b3c8cea1a841f0045a614c2443c63193991d0`; application source was unchanged after the preview commit.
- QA-01 remains NOT RUN because these are GET smoke checks, not Playwright E2E or real-device acceptance.


## Latest PR-head verification — 2026-12-26
- Commit: `ce8393b944ef8deac8fb927e884983377fc6f4ef`.
- GitHub Actions CI run 218 (`51889149004`): completed / success. All 12 listed workflow steps completed successfully, including dependency installation, dependency advisory report, AI-free runtime gate, SQLite backup/restore integration test, unit tests, typecheck, lint, npm audit and production build.
- Dependency installation explicitly used the `npm install` fallback because `package-lock.json` is absent. REL-01 remains NOT RUN; release packaging uses `npm ci` and therefore remains blocked until a reviewed lockfile is committed.
- Vercel Preview deployment `dpl_BRd9vtU6sGXhQXtmRX1K7Bz4Fxfw` for the same commit reached READY. GitHub commit status contexts `Vercel` and `Vercel Deployments` both report success.
- This run does not close SEC-02, SEC-03, DATA-01, OPS-01, PAY-01, QA-01, PROD-01 or LEGAL-01.

## Commerce integrity workstream — 2026-12-26
- COM-01 reproduction: CI run 227 on commit `2f4c57ef0b657909e3a648c29307819eed5242ee` failed at the new regression assertion because the existing implementation did not reject reuse of an idempotency key with a changed order payload. This is the expected RED result and confirms the defect.
- Remediation added on the PR #35 branch: SHA-256 fingerprint of normalized customer/contact fields and canonically ordered variant/quantity items; fingerprint stored with commerce orders and cart checkout requests; same-key/different-payload requests return a conflict; legacy rows without a fingerprint fail closed as unverifiable.
- SQLite migration is additive: `request_fingerprint` columns are added when absent. Tests cover order mismatch, cart-request mismatch, idempotent retry, and migration from the prior schema.
- Checkout API maps fingerprint mismatch/unverifiable conditions to HTTP 409.
- Status remains NOT RUN until the latest CI run completes successfully; no production DB migration has been executed.


- COM-01 verification update: GitHub Actions CI run 235 (`51890034202`) completed successfully on commit `12a45b6e98225eecf371f42b37c8c7cdb1c7f011`. The full verify job passed, including unit tests covering order/cart payload mismatch, same-payload idempotency, inventory non-duplication, and migration from the prior SQLite schema. Typecheck, lint, npm audit and production build also passed.
- The latest PR head after documentation-only updates is `9f9fd1ef7f56b41313e15468083782d3e836ec53`; CI run 237 is still in progress. No application source changed after the verified code commit.


## REL-01 lockfile candidate update — 2026-12-26
- Generated `package-lock.json` with Node.js 22 / npm in GitHub Actions run 245; lockfileVersion 3, 363 package entries, 193,309 bytes.
- Clean candidate install `npm ci --ignore-scripts --no-audit --no-fund`: PASS in CI run 245 (`51890412412`).
- Candidate artifact SHA-256: `3bc39c77f1e28e2aec8fd11a3ce4be9b0a06816c01e7a10e824d08c414258e39`.
- The generated lockfile was committed by the branch-scoped workflow to the PR #35 branch; no changes were made to `main`.
- A GITHUB_TOKEN-triggered PR run on the bot commit returned `action_required`; a follow-up repository-authored commit is required to trigger the full verify workflow on the lockfile-bearing head. REL-01 remains NOT RUN until that full run proves the normal CI path uses `npm ci` and completes tests/build.

- REL-01 closure evidence: `package-lock.json` committed to PR #35 branch. CI run 251 (`51890612908`) on commit `9bb59d14f6b5d1342896e34e5916a2311326b05a` passed all verify steps. Job logs confirm the normal `Install dependencies` step executed `npm ci` (not the fallback), followed by AI-free check, SQLite backup/restore test, unit tests, typecheck, lint, npm audit and production build. Lockfile is npm lockfileVersion 3 with 363 package entries. Release packaging can now use deterministic install; final release still depends on other blockers.

- Latest PR-head verification: CI run 258 (`51890811850`) on commit `eeea5cb6538fc012cade0aee5af957f28519d36e` completed successfully. The standard verify job selected `npm ci` and passed AI-free, SQLite backup/restore, tests, typecheck, lint, npm audit and build. Lockfile candidate job also completed successfully without changing the committed lockfile.
