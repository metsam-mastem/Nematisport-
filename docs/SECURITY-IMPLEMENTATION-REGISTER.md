# Security Implementation Register

**Baseline date:** 2026-12-26  
**Status:** Active; evidence-based; not a certification  
**Security work branch:** `security/defense-in-depth-2026-12-26`

This register distinguishes documented design, repository implementation, automated test evidence, and deployed operational verification. A green unit test does not prove production security.

## 1. Product and architecture baseline

The current product decision under review is an online storefront/web application with a future native Android client. PR #35 proposes removing the embedded AI/LLM Studio from the active product runtime; PR #34 proposes web + native Android architecture. Both remain unmerged. Security work must preserve a clean boundary between current behavior and target architecture.

- Do not expose admin/customer-data operations until server-side identity and authorization are implemented.
- Do not assume a PWA is a native Android application.
- Do not treat AI-free regression checks as proof that all historical branches or documentation references have been removed.
- Keep payment processing disabled until provider callbacks, replay controls, idempotency, and reconciliation are verified.

## 2. Evidence status

| Control | Repository evidence | Automated evidence | Deployed evidence | State |
|---|---|---|---|---|
| Bounded JSON body parsing | Requires explicit application/json or application/*+json; rejects missing/unsupported media types; returns 415 for unsupported types | Focused regression tests added; latest CI run pending | Not verified | Implemented / CI pending |
| Order API rate-limit spoofing mitigation | Caller-controlled forwarding headers no longer used for identity | CI run in progress on latest head | Trusted proxy and direct-origin behavior not verified | Partial |
| Baseline response headers | Added in Next config on security branch | Build still running | Production response headers not inspected | Partial |
| CodeQL | Security workflow added | Latest analysis in progress | N/A | Pending |
| Dependency advisory audit | Security workflow added | Latest audit passed | N/A | CI verified |
| Dependency Review | Not active in workflow | Previously failed because Dependency Graph unavailable | N/A | Blocked on repo setting |
| Dependency lockfile | No package-lock.json on main at reviewed point | CI currently uses npm install | N/A | Open |
| Admin identity / RBAC | Architecture documented only | No implementation tests | No admin surface approved | Not implemented |
| Secure session lifecycle | Design documented only | Not tested | Not verified | Not implemented |
| CSP | Deliberately not enforced | No report-only browser evidence | Not verified | Deferred |
| Secret scanning / push protection | Native settings not confirmed | No settings evidence | N/A | Unverified |
| Branch protection | Legacy protection endpoint returned 403 to the connected integration; no rulesets were returned | Cannot infer effective branch protection from this | N/A | Unverified |
| Backup/restore | CI tests exist in product workstream | PR #35 reports CI backup/restore test passed | Physical/hosted restore drill absent | Partial |
| Payment callbacks | Fail-closed / disabled in reviewed product evidence | No signed-callback acceptance evidence | Not verified | Blocked |

## 3. Latest CI observations

- PR #35 commit `ae33ff7368798e029917550df65047c03039f4a6`, run 191: CI completed successfully; Vercel deployment check for that commit failed. This is not the latest PR #35 head.
- PR #35 latest head `b61b3c8cea1a841f0045a614c2443c63193991d0`, run 210: tests, typecheck, lint, dependency advisory report, AI-free check, and SQLite backup/restore test steps completed successfully; production build was still running at last observation.
- PR #36 latest head `a6099d072d50f073bde2b779513bb112f40049ff`, run 211: tests, typecheck, lint, npm audit, and backup/restore test steps completed successfully; production build was still running at last observation.
- PR #36 Security analysis run 11: dependency advisory audit passed; CodeQL analysis was still running at last observation.
- PR #34 commit `16f52472bbd74a9240fbb37c5d31e31fdd0ff41d`: CI run 186 passed and Vercel checks passed for that commit. It remains an unmerged proposal.

Re-query workflow runs and commit statuses before changing any state to PASS.

## 4. Branch / PR coordination

| PR | Purpose | Current disposition |
|---|---|---|
| #34 | Online web + native Android architecture | Open; CI passed for reviewed head; product proposal requires reconciliation |
| #35 | Remove AI subsystem from active runtime; commercial governance | Open Draft; latest CI still in progress at last observation |
| #36 | Defense-in-depth security baseline | Open Draft; latest CI and CodeQL still in progress at last observation |
| #28 | Read-only catalogue import audit | Open; keep imported data untrusted and unpublished pending seller verification |

No PR is authorized to merge or deploy by this register. Compare current heads and changed-file lists immediately before integration. Do not force-push, rewrite, or edit another contributor's branch.

## 5. Next gates

1. Confirm final CI and Vercel outcomes for the latest heads of #35 and #36.
2. Resolve #34/#35 product and runtime decisions; preserve the online web + native Android target only after owner review.
3. Generate a real lockfile with the project package manager in a controlled checkout; review it, commit it, then use `npm ci`. Do not hand-author a lockfile.
4. Enable GitHub Dependency Graph; restore Dependency Review after verifying it works.
5. Verify repository secret scanning, push protection, branch protection, required reviews, and required status checks in GitHub settings.
6. Confirm hosting topology, trusted proxy behavior, and direct-origin blocking; then select a per-client/distributed rate limiter appropriate to the deployment.
7. Implement identity provider mapping, server-side sessions, RBAC, CSRF/origin protection, and audit events before any admin endpoint.
8. Test CSP in report-only mode and verify actual production headers/cookies before enforcement.
9. Perform a hosted backup/restore drill and staging security review.
10. Keep payment integration disabled until signed callbacks, replay defense, idempotency, and reconciliation pass.

## 6. Closure rule

A finding can be closed only with all applicable evidence:
- implementation commit or verified platform setting;
- positive and negative automated tests;
- deployment/staging verification for infrastructure controls;
- accountable human reviewer;
- residual-risk note.

Do not convert "documented", "CI passed", or "preview built" into "production secure".
