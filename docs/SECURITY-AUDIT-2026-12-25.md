# Security and Reliability Audit — 2026-12-26

## Scope and evidence
Reviewed repository `metsam-mastem/Nematisport-`, default branch `main`, baseline commit `0ec86cba593f062e2d9247197722f8c568abbf3e). This was GitHub tree, source, configuration, commit, branch and issue/PR inspection. It is not a local execution, penetration test, production deployment review or proof of zero defects.

## Findings register
| ID | Severity | Finding | Required remediation |
|---|---|---|---|
| SEC-01 | High | Studio chat rate limiting used one shared key before access-code validation, enabling invalid requests to consume shared capacity. | Remove the Studio endpoint; do not retain the unneeded feature. |
| SEC-02 | High | Public inquiry and checkout rate limits derive identity from forwarded headers. | Trust only headers overwritten by a controlled reverse proxy; block direct-origin bypass and test spoofing. |
| SEC-03 | High | Authenticated admin/RBAC is absent. | Implement server-side identity, sessions, role matrix and audit trail before admin functions. |
| REL-01 | High | No tracked package-lock.json; install workflows use npm install. | Generate and review lockfile; switch CI/release to npm ci. |
| REL-02 | Medium | Release workflow includes a feature-branch trigger. | Restrict release workflow to approved default branch, tags or manual dispatch with release approval. |
| DATA-01 | High | Telegram source data does not prove current product identity, price, stock or media rights. | Human review and explicit commercial approval before publication. |
| OPS-01 | High | Backup/restore scripts exist, but a real target-device restore drill is not evidenced. | Execute and record restore drill, integrity checks and recovery objectives. |
| PAY-01 | High | Payment callbacks and full order lifecycle are not production-ready. | Keep payment disabled until public callback, signature verification, replay protection and reconciliation pass. |
| QA-01 | Medium | Complete Playwright user-journey coverage is not evidenced. | Add browser tests for core Persian/English commerce journeys. |
| AI-REM-01 | Medium | User-directed removal of the local AI subsystem is required. | Remove the complete runtime and references from the cleanup branch; retain Git history for rollback. |

## Positive controls observed
- Checkout totals and item snapshots are derived from SQLite catalogue records, not browser-supplied prices.
- SQLite transactions use BEGIN IMMEDIATE for order/request mutations.
- Idempotency keys are unique in relevant commerce records.
- Cart purchase requests do not reserve or decrement stock.
- External payment routes fail closed in local-only mode.

## AI subsystem removal boundary
The cleanup proposal removes embedded Studio UI and routes, prompt/context/tool logic, model access-control helpers and tests, local model installer/start scripts, model environment variables, PWA cache references, landing navigation, and AI-specific runtime/research documentation. Generic commerce UI primitives and media assets are retained when not dependent on the removed subsystem.

Historical AI-specific branches are not deleted by this change. Git history and branches remain recovery evidence; they are not active runtime dependencies. Any future branch cleanup requires separate reachability and PR review.

## Limitations
No repository code was executed in a local build environment during this audit. Findings based on source inspection must not be reported as runtime-reproduced defects. No claim of production readiness is made.

## Release gate
Do not declare production-ready until authenticated administration, verified catalogue import, reservation lifecycle, backup/restore drills, trusted proxy configuration, payment decision and real-device RTL/LTR acceptance are evidenced.
