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
| Bounded JSON body parsing | Explicit application/json or application/*+json allowlist; missing/unsupported types rejected; bounded streaming body | CI run 221 passed tests, typecheck, lint, npm audit and build on head ceab1f5 | Runtime behavior not independently tested in deployed environment | Implemented / CI verified |
| Inquiry and checkout rate limits | Caller-controlled forwarding headers not used; shared single-instance SQLite bucket | CI run 221 passed | Trusted proxy and real multi-instance behavior not verified | Partial / deployment blocker |
| Shared-bucket availability | Checkout uses 5 requests / 15 min globally; inquiries 8 / 15 min globally; Studio 12 / min globally on this branch | Logic covered only indirectly; abuse/load test absent | Not verified | Known residual risk |
| Baseline response headers | Added in Next config on security branch | CI production build passed | Actual response headers not inspected on preview/production | Implemented / deployment unverified |
| CodeQL and dependency analysis | Security workflow added | Security analysis run 17 is pending at last observation | N/A | Pending |
| Dependency advisory audit | Security workflow added | CI run 221 passed npm audit; Security analysis pending | N/A | CI verified for CI workflow |
| Dependency Review | Not active in workflow | Previously blocked because Dependency Graph unavailable | N/A | Blocked on repository setting |
| Dependency lockfile | No package-lock.json on reviewed main tree | Workflow still uses npm install, not npm ci | N/A | Open |
| Admin identity / RBAC | Architecture documented only; no admin API approved | No implementation tests | No admin surface approved | Not implemented |
| Secure session lifecycle | Design documented only | Not tested | Not verified | Not implemented |
| CSP | Deliberately not enforced pending inventory/report-only phase | No browser report-only evidence | Not verified | Deferred |
| Secret scanning / push protection | Native settings not confirmed | No settings evidence | N/A | Unverified |
| Branch protection | Legacy protection endpoint unavailable to integration; no rulesets returned | Effective policy cannot be inferred | N/A | Unverified |
| Backup/restore | Product scripts and CI test exist | CI run 221 backup/restore step passed | Hosted restore drill absent | Partial |
| Payment callbacks | Zarinpal request/callback endpoints return disabled responses in reviewed branch | No signed-callback acceptance evidence | Not verified | Disabled / blocked |

## 3. Latest verification evidence

- Security PR #36 head: `17fcb222f9a72c116c3384332181c85b1a210bd6`.
- CI run 224 (`51889580277`): **success** on the exact current head. The verify job passed dependency installation, advisory reporting, SQLite backup/restore script test, node tests, typecheck, lint, npm audit, and production build.
- Security analysis run 19 (`51889580200`) for the exact same head remains **pending**; the jobs endpoint currently reports zero jobs. CodeQL is therefore not verified and must not be marked PASS.
- Earlier CI run 221 passed on `ceab1f5`; run 224 supersedes it for the current head.
- The parser regression history remains relevant: run 219 failed on a malformed regular expression; the parser was corrected in `d9dbac1`, and explicit media-type tests were added in `ceab1f5`.
- Vercel preview feedback is not proof of a successful deployment or production release. No production deployment is claimed.
- PR #36 remains open and Draft; no merge is authorized.
- PR #34 and PR #35 remain open/unmerged. Do not merge this security branch until shared-file conflicts and product decisions are reconciled.

Re-query the latest run and deployment statuses before changing any state to PASS.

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

**Remediation on this branch:** redirects are now manual and every redirect target is validated as HTTPS `cdn4.telesco.pe` before the next request; credentials and alternate ports are rejected. Response bytes are consumed incrementally with a hard 12 MiB ceiling, including when Content-Length is absent or inaccurate. Regression tests cover off-host redirects and streaming-size enforcement. **State: implemented; awaiting CI run for current head.**

### SEC-PAY-01 — External payment is disabled

The reviewed Zarinpal request and callback routes fail closed. Keep them disabled until public HTTPS callback reachability, signed provider verification, replay defense, idempotency, reconciliation, and negative tests are proven.

## 5. Branch / PR coordination

| PR | Purpose | Current disposition |
|---|---|---|
| #34 | Online web + native Android architecture | Open; product proposal; unmerged |
| #35 | Remove AI subsystem from active runtime; commercial governance | Open Draft; unmerged |
| #36 | Defense-in-depth security baseline and CI analysis | Open Draft; CI 221 passed; Security analysis pending |
| #28 | Catalogue import audit | Prior proposal; verify current state before integration |

No PR is authorized to merge or deploy by this register. Compare current heads and changed-file lists immediately before integration. Do not force-push, rewrite, or edit another contributor's branch.

## 6. Next gates

1. Confirm Security analysis run 17 and Vercel Preview outcome for head `ceab1f5`.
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
