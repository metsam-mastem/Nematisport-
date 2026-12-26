# Nemati Identity & Access Architecture

**Status:** RBAC and persistent session foundations are merged. Generic OIDC Authorization Code + PKCE web login is implemented on this isolated workstream. Operator-only first-admin bootstrap, protected user/role/audit APIs and admin user/audit workspaces are implemented. Recovery/MFA, Android authentication and resource-level guards for all business APIs remain follow-up work.
**Scope:** Public web, customer account, manager workspace, administrator console, future Android client.

## Entry points

| Environment | Route | Required access |
|---|---|---|
| Unified gateway | /portal | Public navigation only |
| Sign-in | /login | Public |
| OIDC start | GET /api/auth/login | Public; begins state/nonce/PKCE transaction |
| OIDC callback | GET /api/auth/callback | Provider response with one-time state |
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
- Login transaction: one-time state hash, nonce, PKCE verifier and safe relative return path, expiring after ten minutes.
- Audit event: actor, action, target, scope, timestamp, outcome and correlation ID.

## Roles and boundaries

| Role | Scope | Typical capabilities |
|---|---|---|
| Customer | Own account | Own profile, own orders, own inquiries |
| Manager | Assigned division/location | Scoped orders, inquiries, catalog, production and reports |
| Admin | Global | Role assignment, staff management, settings, audit and cross-scope operations |

New external identities receive customer-only access. Manager/admin access is never inferred from email or provider claims. Managers require an explicit non-empty scope. Admin is global and requires a separately controlled bootstrap; normal role-management code deliberately refuses to grant admin. Self-role changes are denied.

## Authentication protocol

The web client uses a configured generic OpenID Connect provider:
- Authorization Code flow with PKCE S256.
- Per-attempt cryptographically random state and nonce.
- Provider discovery from the configured issuer; HTTPS required in production.
- Requested scopes: openid, email and profile; only validated ID-token claims establish the local external identity.
- Callback verifies issuer, signature, expiry, state, nonce and PKCE through openid-client before creating a local account or session.
- Exact callback URI comes from NEMATI_OIDC_REDIRECT_URI and must end in /api/auth/callback.
- Browser session cookie: HttpOnly, Secure in production, SameSite=Lax, Path=/, one-hour Max-Age.
- State cookie is HttpOnly, SameSite=Lax and scoped to the callback path for ten minutes.
- Account linking is by exact issuer + provider subject only; matching email never links accounts.
- Logout revokes the database session and clears the cookie.

Android should use Authorization Code + PKCE through the system browser and an app link/custom URI callback only after a separate mobile-client registration and redirect-URI review. Do not embed a confidential client secret in Android.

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
- NEMATI_OIDC_ISSUER: exact issuer identifier from the identity provider.
- NEMATI_OIDC_CLIENT_ID: registered web client identifier.
- NEMATI_OIDC_CLIENT_SECRET: server-side only; omit only for a provider-supported public client.
- NEMATI_OIDC_REDIRECT_URI: absolute HTTPS callback URL ending in /api/auth/callback.
- NEMATI_SESSION_SECRET: legacy signed-session key; not used by opaque database sessions.

Do not deploy until the provider is configured, callback URI is registered, durable backups are enabled and provider-specific integration tests pass. Recovery and MFA remain pending. A one-time operator-only first-admin bootstrap, protected user/role/audit APIs and admin user/audit workspaces are now implemented. Business API resource guards and Android authentication remain pending.

## Operational boundary

This implementation provides web OIDC login, validated external identity persistence, customer-only self-registration, opaque revocable sessions, logout, protected user governance and audit endpoints. Privileged role changes revalidate the persisted actor session inside the same database transaction. It does not claim to provide account recovery, MFA, account recovery, MFA, Android authentication or resource-level guards for every business API.
