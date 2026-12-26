# Nemati Identity & Access Architecture

**Status:** Identity/RBAC foundations are merged. Persistent local identity, role bindings and revocable opaque sessions are implemented on an isolated workstream. Provider-backed login and role-management UI remain pending.
**Scope:** Public web, customer account, manager workspace, administrator console, future Android client.

## Entry points

| Environment | Route | Required access |
|---|---|---|
| Unified gateway | /portal | Public navigation only |
| Sign-in | /login | Public; provider callback pending |
| Customer account | /account | Active customer session |
| Manager workspace | /manager | Manager role in at least one scope, or global admin |
| Administrator console | /admin | Global admin only |
| Sign out | POST /api/auth/logout | Same-origin request; revokes current session |
| Denied | /forbidden | Public explanation |

A URL is navigation, never proof of authorization. Every protected page and protected API must independently enforce server-side policy.

## Identity model

- User: immutable internal subject identifier and lifecycle state.
- External identity: exact issuer + immutable provider subject. Email is an attribute, never an account-link key.
- Session: cryptographically random opaque bearer token; only SHA-256 digest is persisted.
- Role binding: role plus optional organizational scope.
- Permission: explicit action/resource capability.
- Audit event: actor, action, target, scope, timestamp, outcome and correlation ID.
- Recovery grant: single-use, short-lived, hashed and audited.

## Roles and boundaries

| Role | Scope | Typical capabilities |
|---|---|---|
| Customer | Own account | Own profile, own orders, own inquiries |
| Manager | Assigned division/location | Scoped orders, inquiries, catalog, production and reports |
| Admin | Global | Role assignment, staff management, settings, audit and cross-scope operations |

New external identities receive customer-only access. Manager/admin access is never inferred from email or provider claims. Managers require an explicit non-empty scope. Admin is global and requires a separately controlled bootstrap; normal role-management code deliberately refuses to grant admin. Self-role changes are denied; the last active admin cannot be revoked.

## Authentication protocol

The repository has not selected an identity provider. Do not invent a password database or a shared administrator passcode.

Target protocol:
- Web: OpenID Connect Authorization Code flow.
- Android: Authorization Code + PKCE through the system browser.
- Server validates issuer, audience, signature, expiry, nonce, state and redirect URI.
- Browser session cookie: HttpOnly, Secure in production, SameSite=Lax or stricter where compatible, Path=/, bounded Max-Age.
- Rotate session identifiers after authentication and privilege changes; revoke on logout, identity recovery, account suspension and role changes.
- Never put bearer tokens in localStorage, URLs, analytics or logs.

The external identity adapter may create or find a local account only after a trusted OIDC callback has completed all protocol validation. It deliberately does not link accounts by matching email. Session creation returns an opaque token once; store it only in an HttpOnly cookie. The database stores only its SHA-256 digest. Session resolution checks active account state, expiry, revocation and live role bindings.

## Authorization rules

- Deny by default.
- Check permissions on the server, not only in navigation or React components.
- Check ownership for customer resources.
- Check organizational scope for manager resources.
- Re-check authorization on every API request and mutation.
- Never trust role, user ID, scope, price, owner ID or status from a browser payload.
- Admin-only actions require explicit audit records and, for sensitive changes, step-up authentication and confirmation.

## Configuration contract

- NEMATISPORT_DB_PATH: persistent writable SQLite path; back up and protect this file.
- NEMATI_SESSION_SECRET: legacy signed-session secret used by the initial foundation; new opaque DB sessions do not require it.
- NEMATI_OIDC_ISSUER
- NEMATI_OIDC_CLIENT_ID
- NEMATI_OIDC_CLIENT_SECRET (server-side only)
- NEMATI_OIDC_REDIRECT_URI

Do not mark authentication production-ready until callback validation, durable backups, session revocation tests, logout, recovery, MFA policy and integration tests are complete.

## Implementation boundary

The persistence workstream adds account/identity/role/session storage, hashed bearer-token storage, logout revocation, role-change revocation and audit records. It does not yet provide an OIDC callback, production session-cookie issuance after login, account recovery, MFA, a protected admin role-provisioning API or business API guards. Protected routes fail closed without a valid active database session.
