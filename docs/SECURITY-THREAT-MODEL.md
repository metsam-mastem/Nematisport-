# Nematisport Security Threat Model

**Status:** Baseline / living document  
**Baseline reviewed:** 2026-12-26  
**Scope:** Repository, web application, data flows, CI/CD, deployment boundary, and authorized human/AI contributors.

This document is a working threat model, not a penetration-test report, certification, or claim that all controls are implemented.

## 1. System and assets

The repository is a Next.js / TypeScript platform for a sportswear and print business. The reviewed default-branch evidence includes storefront and catalogue behavior, enquiry/checkout APIs, SQLite persistence, Telegram-derived catalogue/media inputs, GitHub Actions, and release packaging. Open pull requests describe competing product/runtime directions. Treat those proposed architectures as unmerged until reconciled.

Protect these assets:

1. Customer contact details, enquiries, order requests, and any future account data.
2. Product catalogue, prices, stock, supplier/source provenance, and media.
3. Order totals, idempotency records, payment state, and future payment credentials/tokens.
4. Administrative identities, sessions, permissions, audit events, and approval records.
5. SQLite databases, WAL files, backups, restore keys, and deployment secrets.
6. Source code, Git history, release artifacts, CI credentials, signing keys, and deployment configuration.
7. Availability, integrity, and business continuity.

## 2. Trust boundaries

| Boundary | Untrusted input / risk | Required control |
|---|---|---|
| Browser → web/API | Arbitrary JSON, headers, cookies, replay, automation | Schema validation, bounded streaming bodies, rate limits, CSRF/origin controls where applicable, server-side authorization |
| Internet → reverse proxy → app | Spoofed forwarding headers, direct-origin access | Explicit trusted-proxy model, overwrite forwarded headers, block direct origin access |
| App → SQLite/filesystem | Injection, path traversal, concurrency, corruption | Parameterized queries, least privilege, constrained paths, transactions, integrity and restore tests |
| External catalogue/media source → import | False price/stock, malicious files, duplicate or stale records | Quarantine, provenance, type/size checks, hash verification, human approval before publication |
| GitHub event → Actions | Untrusted PR code, poisoned artifacts, token overreach | Least-privilege token permissions, no secrets in fork PRs, pinned actions, protected release environment |
| Contributor/AI agent → repository | Accidental destructive edits, prompt injection in data, secret exposure | Scoped branches, reviewed diffs, no production secrets, explicit approval for deploy/merge/permissions |
| App → payment provider (future) | Forged callbacks, replay, duplicate settlement | Signature verification, timestamp/replay window, idempotent reconciliation, fail-closed state machine |

## 3. Current identity and administrative boundary

The reviewed default-branch API search did not identify an implemented administrative API or server-side admin/RBAC system. Product roadmap documents explicitly defer local authentication and role-based access. Therefore:

- Treat the absence of an admin API as an intentional security boundary; do not add customer/order/catalogue administration endpoints until server-side identity and authorization are designed and tested.
- The Studio endpoint's `STUDIO_ACCESS_CODE` is a shared access gate for a local AI feature, not a user identity, session system, or role model. It must not be reused to authorize administrative actions. PR #35 proposes removing Studio from the active runtime; resolve that product decision before designing a replacement.
- The Studio shared secret should be long, random, server-only, rotated after suspected exposure, and never embedded in source, static assets, logs, or deployment artifacts.
- Public health/status responses should avoid disclosing internal model names, hostnames, environment variables, or infrastructure topology.
- When admin functionality is introduced, define roles and resource-level permissions first; deny by default; use secure server-managed sessions, CSRF/origin protection, recovery controls, and immutable audit events.

## 4. Threat scenarios

| ID | Scenario | Impact | Minimum mitigation / verification |
|---|---|---|---|
| THR-01 | Public caller spoofs X-Forwarded-For to bypass or poison rate limits | Abuse, denial of service | Trust only a documented proxy that overwrites forwarding headers; block direct-origin traffic; test spoofed headers |
| THR-02 | Unauthenticated caller reaches administrative operations | Data disclosure or destructive business actions | No admin route until server-side identity, RBAC, session protection, audit trail, and negative authorization tests exist |
| THR-03 | Oversized, malformed, or repeated requests exhaust resources | Availability loss | Stream limits before parsing, timeouts, rate limits, bounded concurrency, request-size tests |
| THR-13 | One caller exhausts a shared global rate-limit bucket used by all visitors | Public inquiries/checkout become unavailable to legitimate customers | Treat current fixed shared buckets as interim only; verify trusted edge proxy/direct-origin controls and deploy a per-client/distributed limiter with abuse/load tests before public launch |
| THR-14 | Unauthenticated Studio health/status endpoint exposes provider, model, mode, and access-configuration metadata | Internal implementation fingerprinting and unnecessary information disclosure | Return only the two UI capability booleans; regression tests enforce an allowlisted response shape. Implemented on security branch; deployment verification pending |
| THR-15 | Media sync follows an untrusted redirect before validating its destination, or buffers an oversized response before enforcing the byte limit | Server-side requests to unintended destinations or memory exhaustion in the media-sync workflow | Manual redirects validate each target before requesting it; host/protocol/port are restricted and a 12 MiB streaming byte ceiling is enforced. CI tests passed on head 001a904 |
| THR-04 | Catalogue import promotes forged prices, stock, or media | Fraud and customer harm | Quarantine imported records; validate provenance and hashes; require human approval; keep unverified stock/prices non-purchasable |
| THR-05 | Checkout or payment callback is replayed or forged | Duplicate orders, incorrect payment/order state | Server-calculated totals, idempotency, signed callbacks, replay protection, reconciliation, state-machine tests |
| THR-06 | SQL, path, or command injection | Data compromise or code execution | Parameterized SQL, allowlisted paths, no shell interpolation, static analysis and regression tests |
| THR-07 | Secrets enter Git, logs, artifacts, or client bundles | Account takeover and lateral movement | Secret scanning, server-only environment variables, redaction, rotation and revocation runbook |
| THR-08 | Compromised dependency or GitHub Action executes in CI | Source or release compromise | Lockfile, dependency review, minimal token permissions, pinned action SHAs, protected release workflow |
| THR-09 | Backup is copied, exposed, or cannot be restored | Data loss or disclosure | Access-controlled encrypted backups, retention, integrity checks, scheduled restore drills |
| THR-16 | Workflow action tags move after review or a compromised tag points to altered code | Unreviewed third-party code executes with CI permissions | Pin actions to reviewed full commit SHAs, use least-privilege workflow permissions, and maintain update proposals with Dependabot |
| THR-10 | Malicious content or prompt injection in imported records influences an AI/tool workflow | Unauthorized tool actions or data exfiltration | Treat all external content as data, not instructions; allowlist tools; read-only by default; approval for writes |
| THR-11 | Security headers or cookie settings are weak | XSS/session compromise | Explicit CSP and browser security headers; secure, HttpOnly, SameSite cookies; test production headers |
| THR-12 | Logs expose personal data or secrets | Privacy breach | Structured security events, data minimization, redaction, access controls, retention limits |

## 5. Security invariants

- No administrative write capability without authenticated server-side authorization.
- No client-supplied price, stock, role, owner, or payment status is trusted.
- No unverified catalogue record becomes purchasable.
- No payment is considered successful based only on a browser redirect.
- No forwarded client-IP header is trusted unless the request came through a configured trusted proxy.
- No production secret is available to browser code, untrusted pull-request workflows, or AI agents.
- No deployment or release occurs from an unreviewed feature branch.
- No automated agent may merge, deploy, delete, change permissions, or access production data without explicit authorization.
- Every critical security control has a negative test and an owner.

## 6. Risk treatment and release blockers

The latest reviewed audit identifies these blockers or conditional controls:

| Finding | Current disposition in reviewed evidence | Release requirement |
|---|---|---|
| Admin authentication / RBAC | Not implemented as a safe admin surface | Implement server-side identity, least-privilege roles, session controls, audit trail, and deny-by-default tests |
| Trusted proxy / client IP | Deployment-dependent; forwarded-header trust is unsafe without proxy enforcement. Current fixed shared buckets (checkout 5/15m, inquiries 8/15m, Studio 12/min on this branch) can be exhausted by one caller | Verify proxy overwrite and direct-origin blocking; replace shared global quotas with a tested per-client/distributed limiter before public launch |
| Dependency reproducibility | No tracked package lockfile in the reviewed default-branch tree | Commit and review a lockfile; use deterministic installation |
| Dependency Review | GitHub Action failed because Dependency Graph is not enabled for this repository | Enable Dependency Graph in repository settings, then restore the Dependency Review workflow job |
| Backup / restore | Scripts and CI test exist; production/hosted drills not evidenced | Run and record restore drills on the target deployment |
| Payment callbacks | Disabled / fail-closed in reviewed state | Keep disabled until signed callbacks, replay defense, idempotent reconciliation, and sandbox evidence pass |
| Catalogue provenance | Human verification still required | Maintain quarantine and approval workflow |
| Security headers | Not verified in this review | Implement and test headers against actual app behavior |
| Secret scanning / CodeQL | Repository-native protection settings not verified | Enable native secret scanning where available and retain CI scans |

Do not mark a row complete based on documentation alone. Attach a commit, test result, deployment evidence, and reviewer.

## 7. Verification plan

1. Unit tests for validation, authorization, idempotency, rate limits, and state transitions.
2. Integration tests for API denial paths, SQLite transactions, backup/restore, and import quarantine.
3. CI checks for CodeQL, dependency advisories, secret exposure, typecheck, lint, tests, and production build. Re-enable Dependency Review after GitHub Dependency Graph is enabled.
4. Staging tests for HTTPS, headers, cookies, proxy trust, direct-origin denial, logging, and alerting.
5. Authorized penetration testing of the deployed staging environment before public launch.
6. Recovery drill proving backup integrity and restore to a clean environment.

## 8. Change governance

Keep security work on a dedicated branch and PR. Do not rewrite or force-push another contributor's branch. Before touching shared files, compare the current base SHA and open PR diffs. Security findings must include: stable ID, severity, affected component, evidence, exploit preconditions, impact, remediation, test, owner, and residual risk.


## 9. Newly confirmed availability risk

The security branch currently uses fixed shared SQLite rate-limit keys because caller-supplied forwarding headers are not trusted and a trusted proxy has not been verified. This is safer against spoofed-IP bypass than trusting arbitrary headers, but it is not a per-client limiter:

- Checkout request route: 5 requests per 15 minutes for all callers combined.
- Public inquiry route: 8 requests per 15 minutes for all callers combined.
- Studio route on this branch: 12 requests per minute for all callers combined.

One caller can exhaust these quotas and temporarily deny service to every other visitor. This is a known residual availability risk, not an acceptable final public-launch configuration. Do not solve it by blindly trusting `X-Forwarded-For` or `X-Real-IP`. First verify the actual hosting proxy contract, header overwrite behavior, and direct-origin blocking; then use a per-client/distributed limiter and add abuse/load tests. If the deployment cannot provide a trustworthy client identity, use an edge-managed rate limit or another explicit platform control.
