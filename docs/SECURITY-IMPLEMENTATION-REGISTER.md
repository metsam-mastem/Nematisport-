# Security Implementation Register

**Baseline date:** 2026-12-26  
**Status:** Active; evidence-based; not a certification  
**Security work branch:** `security/defense-in-depth-2026-12-26`

This register distinguishes documented design, repository implementation, automated test evidence, and deployed operational verification. A green CI run does not prove production security.

## 1. Product and architecture baseline

The current product direction is still under review. PR #34 proposes an online web application plus native Android; PR #35 proposes removing the AI/LLM Studio from the active product runtime and establishing commercial execution governance. Both remain open and unmerged. Security changes stay isolated from those contributor branches.

- Do not expose admin/customer-data operations until server-side identity and authorization are implemented.
- Keep payment processing disabled until provider callbacks, replay controls, idempotency, and reconciliation are verified.
- Treat catalogue imports as untrusted until provenance, media integrity, and seller approval are established.
- Do not treat a PWA as a native Android application or a preview deployment as production evidence.

## 2. Evidence status

| Control | Repository evidence | Automated evidence | Deployed evidence | State |
|---|---|---|---|---|
| Bounded JSON body parsing | JSON media-type allowlist; bounded streaming body | CI run 261 passed on head 5915195 | Runtime behavior not independently tested in deployment | Implemented / CI verified |
| Inquiry and checkout rate limits | Caller-controlled forwarding headers ignored; shared SQLite bucket | CI run 261 passed; abuse/load test absent | Trusted proxy and multi-instance behavior not verified | Partial / release blocker |
| Shared-bucket availability | Checkout 5/15m and inquiries 8/15m globally; Studio 12/min | No adversarial load test | Not verified | Known residual risk |
| Baseline response headers | Added in Next config on security branch | CI run 261 build passed | Actual preview/production response headers not inspected | Implemented / deployment unverified |
| CodeQL and dependency analysis | CodeQL JS/TS and npm audit; actions pinned to full commit SHAs | Security run 32 passed on head 5915195 | N/A | CI verified |
| Dependency Review | Not active pending Dependency Graph | Prior attempt blocked by repository setting | N/A | Blocked on repository setting |
| Dependency lockfile | No package-lock.json on main/security branch; PR #35's active branch now contains a generated package-lock.json that must be reconciled before integration | CI uses npm install fallback, not npm ci | N/A | Open |
| Automated dependency updates | Weekly Dependabot policies for npm and GitHub Actions added on security branch | Config included in current PR; not active on main | N/A | Prepared / pending merge |
| Admin identity / RBAC | Architecture documented only; no admin API approved | No implementation tests | No admin surface approved | Not implemented |
| Secure session lifecycle | Design documented only | Not tested | Not verified | Not implemented |
| CSP | Not enforced pending inventory/report-only phase | No browser report-only evidence | Not verified | Deferred |
| Secret scanning / push protection | Native settings not confirmed | No settings evidence | N/A | Unverified |
| Branch protection | Legacy endpoint returned 403; rulesets endpoint returned empty list | Effective policy cannot be inferred | N/A | Unverified |
| Backup/restore | Product scripts and CI test exist | CI run 261 backup/restore passed | Hosted restore drill absent | Partial |
| Payment callbacks | Zarinpal request/callback endpoints fail closed | No signed-callback acceptance evidence | Not verified | Disabled / blocked |
| Studio public health | Only configured/accessRequired booleans returned; provider/model/host/secret state omitted | CI run 261 passed tests, typecheck, lint, audit and build | Deployed endpoint not independently inspected | Implemented / CI verified |
| Telegram media import | Manual validated redirects; 12 MiB streaming ceiling | Regression tests passed in CI run 240 on head 001a904 | Production source behavior not exercised | Implemented / CI verified |

## 3. Latest verification evidence

- Latest PR #36 documentation head: `3f293653c831d40b2cd9b380c0d6f3f100b10901`.
- CI run 261 (`51890771833`) passed on code head `fd2eddf4c058327f1672ba3c1a6da5e60ae82c41`: dependency install, advisory reporting, SQLite backup/restore test, all Node tests, typecheck, lint, npm audit, and production build succeeded.
- Security analysis run 34 (`51890771821`) passed on the same code head: CodeQL JavaScript/TypeScript and dependency advisory audit succeeded. GitHub CodeQL reported no new alerts in code changed by PR #36.
- The current PR #36 head `5915195c54de0fba943774558c4be9dd22d99177` passed CI run 261 and Security analysis run 34. This evidence-register refresh is documentation-only; the code on the tested head is unchanged.
- Media-sync redirect and 12 MiB streaming-boundary tests passed in CI run 261.
- Studio public health response now returns only `configured` and `accessRequired`; its tests passed in CI run 261.
- CI and security workflows pin checkout, setup-node, and CodeQL actions to full commit SHAs. Dependabot weekly npm and GitHub Actions update proposals are configured on this branch and become active only after merge.
- Vercel status on code head `5915195`: deployment blocked by provider rate limit (`retry in 24 hours`). The separate “No required projects to validate” check is not a deployment. No production deployment is claimed.
- PR #36 remains open and Draft; no merge is authorized. PR #34 and PR #35 remain open/unmerged and their product/runtime decisions must be reconciled before integration.

## 4. Confirmed security findings and residual risks

### SEC-AVAIL-01 — Shared global rate-limit buckets

The current interim limiter deliberately ignores caller-controlled forwarding headers. This prevents spoofed-IP bypass, but all callers share one bucket per endpoint. In the reviewed route code, checkout allows 5 requests per 15 minutes and inquiries 8 per 15 minutes; the Studio route uses 12 per minute on this branch. A single remote caller can consume the shared allowance and deny service to legitimate visitors.

**Disposition:** Do not pretend this is a per-client abuse control. Before public launch, confirm hosting topology, trusted proxy overwrite behavior, direct-origin blocking, and deploy a tested per-client/distributed limiter. Add abuse/load tests. Until then, treat public availability as at risk.

### SEC-AUTH-01 — Studio shared access code is not identity

The Studio route uses a shared access-code header rather than authenticated user sessions and RBAC. It is not suitable for administrative authorization. PR #35 proposes removing Studio from the active runtime; reconcile that proposal before investing in a replacement. If Studio remains, replace the shared code with a secure session design and add brute-force/abuse controls.

### SEC-INFO-01 — Public Studio health endpoint discloses implementation metadata

The reviewed `GET /api/studio/chat` handler does not require the Studio access code and returns provider, model identifier, local mode, access-code configuration state, and local-model availability. This is not a credential leak, but it exposes internal implementation and configuration metadata to unauthenticated callers. PR #35 proposes removing Studio from the active runtime; resolve that decision first. If Studio remains, make the health response minimal and non-identifying (for example, a generic availability state), avoid disclosing model/provider/configuration details, and add an unauthenticated response regression test.

### SEC-IMPORT-01 — Telegram media downloader redirect and memory bounds

The original downloader followed redirects automatically and checked the final host only after the request had already been made. It also read the complete response with `arrayBuffer()` before enforcing the 12 MiB limit. This created an SSRF-style redirect window and unbounded response-memory exposure if a source returned a redirect or omitted/misreported Content-Length.

**Remediation on this branch:** redirects are manual and every redirect target is validated as HTTPS `cdn4.telesco.pe` before the next request; credentials and alternate ports are rejected. Response bytes are consumed incrementally with a hard 12 MiB ceiling, including when Content-Length is absent or inaccurate. Regression tests cover off-host redirects and streaming-size enforcement. **State: implemented; regression tests passed in CI run 261 on head `5915195`.**

### SEC-SUPPLY-01 — Mutable GitHub Actions references

The original CI and security workflows referenced actions by movable major-version tags. The security branch now pins checkout, setup-node, and CodeQL actions to full commit SHAs and limits the CI workflow token to `contents: read`. The upstream tags were resolved through the GitHub API; the CodeQL v3 tag object was unsigned, so SHA pinning prevents tag drift but does not substitute for independent source review. Weekly Dependabot proposals for npm and GitHub Actions are configured on this branch; they become active only after merge.

### SEC-PAY-01 — External payment is disabled

The reviewed Zarinpal request and callback routes fail closed. Keep them disabled until public HTTPS callback reachability, signed provider verification, replay defense, idempotency, reconciliation, and negative tests are proven.

## 5. Branch / PR coordination

| PR | Purpose | Current disposition |
|---|---|---|
| #34 | Online web + native Android architecture | Open; product proposal; unmerged |
| #35 | Remove AI subsystem from active runtime; commercial governance | Open Draft; unmerged |
| #36 | Defense-in-depth security baseline and CI analysis | Open Draft; CI run 261 and Security analysis run 34 passed on head 5915195 |
| #28 | Catalogue import audit | Prior proposal; verify current state before integration |

No PR is authorized to merge or deploy by this register. Compare current heads and changed-file lists immediately before integration. Do not force-push, rewrite, or edit another contributor's branch.

## 6. Next gates

1. Retry Vercel Preview after the provider's 24-hour deployment rate limit clears; independently inspect the deployed headers and public Studio health response.
2. Resolve #34/#35 product and runtime decisions; preserve the online web + native Android target only after owner review.
3. Confirm hosting topology, trusted proxy behavior, direct-origin blocking, and a per-client/distributed limiter. The current shared global quota is not a public-launch control.
4. Generate a real lockfile with the project package manager in a controlled checkout; review it, commit it, then use `npm ci`. Do not hand-author a lockfile.
5. Enable GitHub Dependency Graph; restore Dependency Review after verifying it works.
6. Verify repository secret scanning, push protection, branch protection, required reviews, and required status checks in GitHub settings.
7. Implement identity provider mapping, server-side sessions, RBAC, CSRF/origin protection, and audit events before any admin endpoint.
8. Test CSP in report-only mode and verify actual preview/production headers and cookies before enforcement.
9. Perform a hosted backup/restore drill and staging security review.
10. Keep payment integration disabled until signed callbacks, replay defense, idempotency, and reconciliation pass.

## 7. Closure rule

A finding can be closed only with all applicable evidence:
- implementation commit or verified platform setting;
- positive and negative automated tests;
- deployment/staging verification for infrastructure controls;
- accountable human reviewer;
- residual-risk note.

Do not convert "documented", "CI passed", or "preview built" into "production secure".
