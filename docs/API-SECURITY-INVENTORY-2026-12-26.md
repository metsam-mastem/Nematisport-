# API Security Inventory — 2026-12-26

**Repository:** `metsam-mastem/Nematisport-`  
**Inspected baseline:** `main` at `8d89fa987bb90fb9e99a973296320f4b719fcd3a`  
**Inventory:** 22 route handlers under `app/api/**/route.ts` (21 business/security API handlers plus the public readiness probe)  
**Assessment type:** Static source and test-tree inspection; not a penetration test or production topology verification.

## 1. Executive result

The repository has 22 API route handlers across eight route domains: 21 business/security API handlers and one public readiness probe (`/api/health`). Identity and access control are implemented for account, manager and administrator surfaces. Public enquiry and checkout-request endpoints remain intentionally public and use a temporary global SQLite rate-limit bucket. Payment endpoints fail closed; the legacy stock-reserving checkout endpoint is disabled.

**This inventory does not close SEC-03.** Route-level integration coverage for every protected API, live OIDC staging, MFA/recovery and deployed ingress evidence remain outstanding. SEC-02 remains an open release blocker tracked by [issue #83](https://github.com/metsam-mastem/Nematisport-/issues/83).

## 2. Route inventory

| Route | Method | Trust boundary / observed control | Evidence status |
|---|---|---|---|
| `/api/account/inquiries` | GET | Active identity session; `inquiries:read:self`; owner is derived from `session.sub`; no-store | Static review |
| `/api/account/orders` | GET | Active identity session; `orders:read:self`; owner is derived from `session.sub`; no-store | Static review |
| `/api/account/requests` | GET | Active identity session; `orders:read:self`; owner is derived from `session.sub`; no-store | Static review |
| `/api/admin/audit` | GET | `audit:read`; bounded limit/offset; no-store | Static review |
| `/api/admin/users` | GET | `roles:read`; bounded pagination; no-store | Static review |
| `/api/admin/users/[userId]/roles` | POST, DELETE | Same-origin required; session + `roles:assign` / `roles:revoke`; UUID and body validation; database revalidates actor and prevents self-change / web admin elevation | Static review; identity-store tests |
| `/api/admin/users/[userId]/suspend` | POST | Same-origin required; session + `account:suspend`; UUID validation; self-suspension blocked; target sessions revoked | Static review; identity-store tests |
| `/api/auth/login` | GET | OIDC Authorization Code + PKCE; state, nonce and verifier transaction; HttpOnly state cookie; no-store | Static review; live provider staging NOT RUN |
| `/api/auth/callback` | GET | State cookie compared; one-time transaction consumed; PKCE/nonce passed to OIDC client; issuer checked; opaque server session cookie; no-store and no-referrer | Static review; live provider staging NOT RUN |
| `/api/auth/logout` | POST | Same-origin required; persisted session revoked; cookie cleared; no-store redirect | Static review |
| `/api/checkout/orders` | POST | Returns 410; legacy stock-reserving order creation remains disabled | Static review |
| `/api/checkout/requests` | POST | Public purchase-request intake; mismatched Origin rejected when supplied; missing Origin is accepted; 5 requests / 15 minutes on fixed `single-instance` key; bounded JSON; server-side catalogue pricing and idempotency fingerprint; does not reserve stock | Static review; limiter unit tests |
| `/api/inquiries` | POST | Public enquiry intake; mismatched Origin rejected when supplied; missing Origin is accepted; 8 requests / 15 minutes on fixed `single-instance` key; bounded JSON and field validation | Static review; limiter and validator unit tests |
| `/api/manager/inquiries` | GET | Active session; manager role scopes; `inquiries:read:scope`; scoped query; no-store | Static review |
| `/api/manager/inquiries/[inquiryId]/status` | POST | Shared mutation boundary: same-origin before session lookup, manager scope, UUID, bounded JSON, allow-listed status, note length, server-derived actor/scopes; database checks resource scope and transition | Shared-handler tests; route-adapter integration NOT RUN |
| `/api/manager/orders` | GET | Active session; manager scopes; `orders:read:scope`; scoped query; no-store | Static review |
| `/api/manager/orders/[orderId]/items/[itemId]/production` | POST | Shared mutation boundary; database verifies item scope, paid-order gate and legal production transition | Shared-handler tests; route-adapter integration NOT RUN |
| `/api/manager/requests` | GET | Active session; manager scopes; `orders:read:scope`; scoped line-item query; no-store | Static review |
| `/api/manager/requests/[requestId]/items/[itemId]/review` | POST | Shared mutation boundary; database verifies item scope and pending-only review transition | Shared-handler tests; route-adapter integration NOT RUN |
| `/api/payments/zarinpal/request` | POST | Returns 503; external payment initiation disabled | Static review |
| `/api/payments/zarinpal/callback` | GET | Returns 503; no external payment callback is active | Static review |

## 3. Shared security controls

### Identity and ownership
- Customer reads resolve the current server-side session and query by `session.sub`; client-supplied owner IDs are not used.
- Manager scopes are derived from persisted role bindings. Manager list queries filter records and line items by assigned scope.
- Manager mutations derive actor and scopes from the server session, then re-check the target resource scope inside database transactions.
- Administrator role mutations revalidate the persisted actor session in the identity store; ordinary web role assignment cannot grant the global admin role.
- Session revocation occurs on logout, role changes and suspension.

### Request boundaries
- `readJsonBody` accepts JSON media types only, enforces a 32 KiB streaming limit and rejects malformed UTF-8/JSON.
- Manager mutation routes require a valid same-origin Origin before session lookup.
- Administrator role/suspension mutations and logout also require same-origin Origin.
- Public enquiry and purchase-request intake reject a mismatched Origin if present, but do not require the header because the endpoints are public intake surfaces.

### Rate limiting and deployment
- Public intake currently uses fixed key `single-instance`; limits are 8/15 minutes for enquiries and 5/15 minutes for checkout requests.
- Counters are stored in the local SQLite database. This is not a distributed limiter and cannot provide globally consistent per-client limits across multiple instances.
- Forwarding headers are not used to derive client identity. Do not add proxy-header trust until the selected ingress contract is documented and direct-origin access is blocked.
- Keep the SQLite deployment single-instance until the persistence architecture changes.

### Commerce and payment safety
- Purchase requests calculate price from active server-side product/variant records and store an idempotency fingerprint.
- Purchase-request intake does not reserve stock.
- The legacy stock-reserving endpoint is closed with 410.
- Zarinpal request and callback routes return 503. Do not enable them until signed callback verification, replay defense and reconciliation are implemented and tested.

## 4. Test coverage and gaps

| Area | Current evidence | Remaining gap |
|---|---|---|
| Shared manager mutation boundary | PRs #79 and #82 (both merged): `lib/manager-api.test.mjs` covers hostile and missing Origin rejection before identity lookup, anonymous 401, missing scope 403, ID/status validation, malformed JSON, overlong notes, server-derived actor/scope and scoped database rejection for three mutation configurations | These are shared-handler tests, not full Next.js route-adapter tests |
| Identity store and access rules | Unit tests exist for identity access/store and role/session behavior | Full protected-route integration coverage and live OIDC staging |
| Customer ownership | Database query functions constrain account records by user ID; identity/access unit tests exist | Route-level cross-customer negative tests for each customer API |
| Public rate limiter | Unit tests cover scope isolation and expiry | Concurrency, multi-process/multi-instance consistency and deployed ingress behavior |
| Request parsing | Unit tests exist for bounded JSON parsing | Route-level adapter tests across public and privileged APIs |
| Payments | Helper-level Zarinpal tests exist; API routes are disabled | Signed provider callback, replay, settlement and reconciliation are NOT RUN |

### Test discovery — resolved

PR #94 (merged) updated `package.json` to run both `node --test "lib/*.test.mjs" "lib/**/*.test.mjs"`, scoped to the intended `lib/` test tree. Its CI passed, including the nested `lib/payments/zarinpal.test.mjs` suite, typecheck, lint, audit, build and CodeQL. The earlier discovery gap is resolved and [issue #87](https://github.com/metsam-mastem/Nematisport-/issues/87) is closed.

Continue to verify that new nested test files are included by the same CI command; a green test job should still be checked for the expected test suite when adding new test locations.

## 5. Prioritized follow-up

1. **SEC-02 — ingress and distributed rate limiting:** select the real provider/topology; prove direct-origin denial; adopt edge-managed or shared distributed per-client limits; test spoofed headers, concurrency and multi-instance behavior. See issue #83.
2. **SEC-03 — protected API coverage:** add route-adapter integration tests for all customer, manager and admin endpoints, including anonymous, wrong-role, wrong-owner, wrong-scope, malformed input, missing/invalid Origin and cache behavior.
3. **OIDC operational validation:** configure a real provider and execute end-to-end staging sign-in, callback, session persistence, expiry and revocation tests.
4. **MFA and recovery:** implement step-up controls for privileged actions and a replay-resistant, audited account-recovery lifecycle.
5. **Production evidence:** complete hosted backup/restore, monitoring, rollback and browser/device acceptance.

## 6. Status vocabulary

- **PASS:** acceptance evidence exists and is reviewed.
- **PARTIAL:** some controls are implemented, but required evidence or coverage is missing.
- **NOT RUN:** no qualifying test/evidence was observed.
- **BLOCKED:** the capability is intentionally disabled or cannot be safely released.

This inventory is a code-review baseline. It is not a claim of penetration-test completion, production readiness or release approval.
