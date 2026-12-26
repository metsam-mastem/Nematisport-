# Identity, Authentication and Authorization Architecture

**Status:** Implemented web identity foundation; production activation remains configuration- and operations-gated.  
**Baseline:** `main` at `7db6ef6704ae221c87e06fe043cf334e2b08579f`  
**Scope:** Web storefront, customer account, manager workspace and administrator console.

## 1. Current implementation status

| Capability | Repository state | Operational boundary |
|---|---|---|
| OIDC web sign-in | Implemented with Authorization Code flow, state, nonce and PKCE | Requires a real provider registration and deployment secrets |
| Identity mapping | Provider issuer + subject mapped to an internal user | Email is not an identity-matching key |
| Web sessions | Opaque server-side sessions stored in SQLite; token digests persisted | Requires durable persistent storage and secure HTTPS deployment |
| Customer role | Assigned on first successful OIDC sign-in | Customer-only by default |
| Manager role | Explicit scope-bound role grants | Scope must match an allowed business category |
| Administrator role | Global role; first grant uses trusted-shell bootstrap | Never self-assigned from a browser/API |
| Session revocation | Logout, suspension and privilege changes revoke sessions; privileged mutations revalidate the persisted actor session | Verify against the deployed database and hosting topology |
| Audit | Sensitive identity, role, request-review, inquiry and production transitions write audit events | Retention, export and independent backup policy still require operational approval |
| Manager operations | Scoped request-line review, inquiry lifecycle and payment-gated production workflows implemented in PR #74; shared HTTP boundary tests added in PR #79 | Next.js route-adapter integration and live operations validation remain open |
| MFA / step-up | Not implemented | Release gap |
| Account recovery | Not implemented | Release gap |
| Native Android sign-in | Not implemented | Future client; use OIDC Authorization Code + PKCE |
| Production provider validation | Not evidenced in a live staging environment | Release gate |

Do not describe a repository implementation as production-ready until provider configuration, deployment controls, end-to-end tests and operator evidence exist.

## 2. Trust and identity flow

```text
Browser
  -> OIDC authorization endpoint
  -> registered callback (/api/auth/callback)
  -> issuer / audience / signature / state / nonce / PKCE validation
  -> internal user + external identity mapping (issuer, subject)
  -> opaque session token (digest stored server-side)
  -> HttpOnly session cookie
  -> active account + current role bindings
  -> permission check
  -> owner/scope-constrained data query
  -> no-store response
```

The browser is not authoritative for the actor, role, owner ID or manager scope. The server resolves the session and derives ownership/scope from persisted records.

## 3. Roles and access surfaces

| Principal | Allowed surface | Boundary |
|---|---|---|
| Guest | Public catalogue, enquiry and purchase-request intake | No account ownership; no privileged data |
| Customer | `/account` | Own records only; ownership derives from session subject |
| Manager | `/manager` | Assigned scopes only; mixed-scope records are filtered per line |
| Administrator | `/admin`, `/admin/users`, `/admin/audit` | Global administrative permissions |
| Unauthenticated | `/login` | No protected data access |

Canonical navigation is `/portal`. Navigation visibility is usability only; each page, API and data operation must independently enforce authorization.

## 4. Authorization rules

- Use explicit permissions and deny by default.
- Resolve the current account and active role bindings from the server-side identity store for privileged operations.
- Derive customer ownership from the verified session subject; never trust a submitted user/owner ID.
- Derive manager scopes from persisted role bindings; never trust a browser-supplied scope.
- Enforce resource scope in the database query or transaction, not only in the UI.
- Re-check the active persisted actor session inside privileged identity mutations.
- Revoke active sessions when roles change or an account is suspended.
- Do not let ordinary role APIs grant global administrator access.
- Do not link historical guest records to accounts by email or telephone.
- Keep payment and stock-reserving order transitions disabled until their full lifecycle and reconciliation are verified.

## 5. First administrator bootstrap

The first global administrator is provisioned only from a trusted deployment shell after the target identity has completed OIDC sign-in.

Required operator controls:
1. Resolve the exact OIDC issuer and subject from trusted identity evidence.
2. Run the bootstrap command in dry-run mode.
3. Review the target account and expected change.
4. Set the explicit confirmation value and execute once.
5. Verify the resulting role binding and audit event.
6. Remove temporary bootstrap environment values from the shell/deployment context.

Never add a default admin credential, email-based bootstrap, public bootstrap endpoint or self-promotion control. If all prior administrators are suspended/disabled, the operator bootstrap revokes stale admin bindings and audits those revocations before granting a replacement; reactivating an old account does not restore its former global role.

## 6. Deployment configuration

Use `.env.identity.example` as the variable-name reference. Store real values only in the hosting provider's secret manager.

Required OIDC settings:
- `NEMATI_OIDC_ISSUER`
- `NEMATI_OIDC_CLIENT_ID`
- `NEMATI_OIDC_CLIENT_SECRET`
- `NEMATI_OIDC_REDIRECT_URI` — must exactly match the registered HTTPS callback URL.

The first-admin bootstrap uses temporary trusted-shell values:
- `NEMATI_ADMIN_BOOTSTRAP_ISSUER`
- `NEMATI_ADMIN_BOOTSTRAP_SUBJECT`
- `NEMATI_ADMIN_BOOTSTRAP_CONFIRM`

The legacy `NEMATI_SESSION_SECRET` is retained for compatibility with the earlier signed-session foundation; current OIDC sessions are opaque and stored as SHA-256 token digests in SQLite. Do not remove legacy configuration until code and deployment compatibility are verified.

Operational requirements:
- Serve the application only through correctly configured HTTPS.
- Use persistent storage for the SQLite database; ephemeral filesystems are not acceptable.
- Restrict direct-origin access and define which proxy is trusted to overwrite forwarding headers before using client IPs for rate limiting.
- Keep database backups encrypted and access-controlled; test restore on the actual hosting target.
- Keep provider secrets and bootstrap values out of Git, logs and client bundles.
- Verify cookie flags, callback URL, response headers, session revocation and database persistence in staging.

## 7. Security verification matrix

Before production approval, exercise at least these negative and positive cases:

- Anonymous access to customer, manager and admin APIs returns 401.
- Authenticated customer access to manager/admin APIs returns 403.
- Manager access to another manager's scope returns 403 and leaks no row or aggregate.
- A customer cannot read another customer's records by changing identifiers.
- Suspended, expired or revoked sessions cannot access protected routes.
- Invalid, missing or cross-origin Origin is rejected on cookie-authenticated state-changing routes.
- Client-supplied actor, role, owner and scope values do not change authorization decisions.
- Role assignment, revocation and suspension are audited and revoke affected sessions.
- Invalid OIDC state, nonce, issuer, audience, callback URL and PKCE inputs fail closed.
- Redirect targets cannot escape the local application origin.
- Rate-limit behavior is tested against the real trusted-proxy topology.
- Every manager workflow transition is tested at the API boundary, including 401, 403, invalid Origin, invalid transition and cross-scope record IDs.

Manager workflow mutation endpoints are implemented in PR #74. PR #79 extracts the common HTTP boundary used by the request-review, inquiry-status and production-status route handlers and adds executable Node tests for anonymous 401, hostile Origin 403 (rejected before session lookup), missing/insufficient scope, malformed identifiers and statuses, cross-scope database rejection, no-store responses, and server-derived actor/scope. PR #82 is merged and adds coverage for missing Origin, malformed JSON and overlong notes. PR #94 is merged and ensures nested test files under `lib/` are included in `npm test`. The tests exercise the shared handler, not the Next.js route modules themselves. Database-level tests separately cover scope isolation, legal/illegal transitions, mixed-scope aggregation and the payment gate. Live staging and route-adapter integration remain distinct verification tasks.

## 8. Open release gates

| Gate | State | Evidence needed |
|---|---|---|
| Provider setup and real OIDC staging sign-in | Pending | Provider registration, secret configuration and end-to-end callback test |
| MFA / step-up authentication | Not implemented | Provider-supported MFA policy and high-risk action tests |
| Account recovery | Not implemented | Secure recovery lifecycle, expiry, replay prevention and audit |
| Android authentication | Not implemented | Native Authorization Code + PKCE and secure credential storage |
| API resource-level authorization coverage | In progress | Route inventory, route-level negative tests and independent review |
| Shared manager HTTP-boundary tests | Implemented in PR #79; extended by PR #82 | Shared handler tests for 401/403, Origin, scope, malformed identifiers/statuses and server-derived authority; missing-Origin/body/length cases from PR #82; adapter integration and live staging remain open |
| Trusted proxy / direct-origin controls | Pending | Hosting topology, spoofed-header tests and ingress restrictions |
| Backup / restore drill | Pending | Successful restore evidence and RPO/RTO |
| Browser E2E and RTL/LTR acceptance | Pending | Automated critical journeys and real-device review |
| Payment and stock lifecycle | Disabled / blocked | Signed callbacks, replay protection, reconciliation and stock state machine |

## 9. Must / must not

**Must**
- Keep authentication, authorization, ownership and scope enforcement server-side.
- Keep every sensitive mutation auditable and transactionally guarded.
- Keep this document synchronized with code, tests and deployment evidence.
- Mark a gate complete only when its acceptance evidence is linked and reviewed.

**Must not**
- Claim MFA, recovery, Android sign-in or production OIDC readiness before implementation and testing.
- Grant admin privileges through public forms, email matching or ordinary role APIs.
- Trust client-supplied identity, role, scope, payment status or ownership.
- Enable payment or stock reservation while the lifecycle is incomplete.
- Treat a passing build or CodeQL run as proof of production security.

## 10. Maintenance

Update this architecture whenever identity schema, OIDC behavior, role permissions, API boundaries, hosting topology or recovery policy changes. Every update must identify the baseline commit and link its implementation and test evidence.
