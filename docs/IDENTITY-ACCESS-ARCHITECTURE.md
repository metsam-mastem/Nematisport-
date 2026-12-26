# Nemati Identity & Access Architecture

**Status:** Foundation implementation on an isolated feature branch. Provider-backed login and persistent account administration are not yet enabled.
**Scope:** Public web, customer account, manager workspace, administrator console, future Android client.

## Entry points

| Environment | Route | Required access |
|---|---|---|
| Unified gateway | /portal | Public navigation only |
| Sign-in | /login | Public |
| Customer account | /account | Valid authenticated session |
| Manager workspace | /manager | Manager role in at least one scope, or global admin |
| Administrator console | /admin | Global admin only |
| Denied | /forbidden | Public explanation |

A URL is navigation, never proof of authorization. Every protected page and protected API must independently enforce server-side policy.

## Identity model

- User: immutable internal subject identifier and lifecycle state.
- External identity: provider + immutable provider subject; email is an attribute, not a stable primary key.
- Session: signed, expiring, revocable server-issued context.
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

Manager scope IDs must be checked against the resource scope on every read and write. Managers cannot grant roles or become administrators. Customers cannot read another customer's records. The administrator role is global and cannot be attached to a non-null scope in the current policy core.

## Authentication protocol

The repository has not selected an identity provider. Do not invent a password database or a shared administrator passcode.

Target protocol:
- Web: OpenID Connect Authorization Code flow.
- Android: Authorization Code + PKCE through the system browser.
- Server validates issuer, audience, signature, expiry, nonce, state and redirect URI.
- Browser session cookie: HttpOnly, Secure in production, SameSite=Lax or stricter where compatible, Path=/, bounded Max-Age.
- Rotate session identifiers after authentication and privilege changes; revoke on logout, identity recovery, account suspension and role changes.
- Never put bearer tokens in localStorage, URLs, analytics or logs.

The issueSessionToken primitive is server-only. It must only receive a stable subject from a trusted OIDC callback plus role bindings loaded independently from the server-owned user/role database. Never map role claims from an identity provider, browser payload, URL or client storage into application permissions. It is not a login endpoint and must never accept client-supplied role claims.

## Authorization rules

- Deny by default.
- Check permissions on the server, not only in navigation or React components.
- Check ownership for customer resources.
- Check organizational scope for manager resources.
- Re-check authorization on every API request and mutation.
- Never trust role, user ID, scope, price, owner ID or status from a browser payload.
- Admin-only actions require explicit audit records and, for sensitive changes, step-up authentication and confirmation.

## Configuration contract

- NEMATI_SESSION_SECRET: cryptographically random secret, at least 32 characters; keep outside Git and deployment logs.
- NEMATI_OIDC_ISSUER
- NEMATI_OIDC_CLIENT_ID
- NEMATI_OIDC_CLIENT_SECRET (server-side only)
- NEMATI_OIDC_REDIRECT_URI

Do not mark authentication production-ready until callback validation, persistent user/role storage, session revocation, logout, recovery, MFA policy and integration tests are complete.

## Implementation boundary

This branch introduces a tested policy/session-signing core and server-gated portal shells. It does not claim to provide a complete production login system: provider callback, durable account store, role-management API, session revocation and populated business dashboards remain follow-up work. Protected routes fail closed when no valid session exists.
