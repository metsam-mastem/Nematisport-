# Identity Core and Authorization Architecture

**Status:** Design baseline — not an implementation claim  
**Decision state:** Provider and deployment-specific session design are intentionally unresolved  
**Applies to:** Web storefront, future Android client, operational/admin APIs

## 1. Security boundary

Until this architecture is implemented and verified:
- Do not expose administrative APIs, customer-data dashboards, role-management endpoints, or privileged write operations.
- Keep public enquiry and purchase-request routes narrowly scoped and independently rate-limited.
- A hidden route, shared passcode, client-side role flag, or obscured navigation item is not authorization.
- Every privileged operation must be denied by default at the server and data-access boundary.

## 2. Logical identity model

Keep these concepts separate:

| Record | Purpose | Security requirement |
|---|---|---|
| User | Stable internal principal | Immutable internal ID; explicit lifecycle state |
| ExternalIdentity | Link to an identity provider subject | Unique provider + subject pair; never identify by mutable email alone |
| Session | Authenticated browser/device context | Server-managed, revocable, bounded lifetime |
| RoleBinding | Assigns a role within a scope | Server-owned; no client-side role assignment |
| Permission | Action on a resource | Explicit allowlist; deny by default |
| AuditEvent | Accountability for sensitive actions | Append-only semantics; actor, action, target, time, outcome, correlation ID |
| RecoveryGrant | Controlled account recovery | Single-use, expiring, hashed at rest, audited |

Do not store raw passwords, access tokens, refresh tokens, recovery secrets, or session secrets in ordinary application tables or logs.

## 3. Authentication strategy decision

Do not build a custom password system as the first implementation. Select an identity provider only after confirming:
1. Hosting topology and supported callback URLs.
2. Web and Android client requirements.
3. Account ownership, recovery, MFA, and account deletion requirements.
4. Provider data residency, cost, exportability, and operational dependency.
5. Whether the owner requires a self-hosted or managed identity service.

Preferred protocol baseline:
- Web: OpenID Connect Authorization Code flow.
- Android: OpenID Connect Authorization Code with PKCE using the system browser.
- Validate issuer, audience, signature, expiry, nonce/state, and redirect URI server-side.
- Do not put long-lived bearer tokens in browser localStorage or URLs.

Provider selection remains an ADR and must not be inferred from this document.

## 4. Session controls

### Web
- Use opaque server-side sessions in a durable session store.
- Cookie flags: Secure, HttpOnly, SameSite=Lax (or stricter where compatible), Path=/; omit Domain unless subdomain sharing is explicitly required.
- Rotate session identifiers after login, privilege change, and recovery.
- Enforce idle and absolute expiry; revoke on logout, credential change, account disablement, and suspected compromise.
- Protect state-changing cookie-authenticated requests with CSRF tokens and Origin/Referer validation.
- Never treat CORS as an authorization control.

### Android
- Use Authorization Code + PKCE through the system browser.
- Keep refresh credentials in Android Keystore-backed secure storage; never in logs, backups, clipboard, or ordinary preferences.
- Use short-lived access tokens and refresh-token rotation/reuse detection.
- Support per-device session revocation.

## 5. Authorization model

Use RBAC for coarse-grained job roles and resource-level checks for actual decisions. Suggested starting roles (not yet assigned to real users):

| Role | Intended scope |
|---|---|
| Owner | Full business administration; high-risk actions require step-up confirmation |
| Administrator | User and operational configuration, excluding owner transfer |
| Catalogue Manager | Product, variant, media, price and provenance workflows |
| Order Operator | Enquiry and purchase-request processing |
| Production Manager | Manufacturing and print work orders, capacity and job status |
| Finance Operator | Financial records and reconciliation, no credential administration |
| Read-only Auditor | Read approved operational records and audit evidence |

Rules:
- Bind roles to a tenant/store/business scope even if the first deployment has only one.
- Check permission on every server request and every sensitive data operation.
- Enforce object ownership/scope in the query, not only in the UI.
- Separate approval from execution for refunds, payment state changes, owner transfer, bulk export, and destructive operations.
- No wildcard administrator role for integrations or automation by default.
- Record denied high-risk actions as security events without leaking secrets.

## 6. Audit and accountability

For each sensitive event record:
- event ID, timestamp, actor ID, authentication/session reference, action, target type/ID, scope;
- outcome (allowed/denied), reason code, request correlation ID;
- before/after hashes or a minimized structured change summary where appropriate.

Never log passwords, tokens, cookies, full payment credentials, or unnecessary customer personal data. Restrict audit-log reads and define retention before production use. Protect audit records from ordinary application-user modification.

## 7. Required negative tests

Before enabling any admin route, test at minimum:
- anonymous request is denied;
- authenticated user without role is denied;
- role from another scope is denied;
- disabled/revoked/expired session is denied;
- client-supplied role, user ID, price, owner, or approval flag is ignored;
- CSRF and invalid Origin requests are denied;
- session ID changes after login and privilege elevation;
- logout and account disablement revoke server-side sessions;
- sensitive actions create audit events;
- concurrent/replayed refresh use is rejected;
- object-level access cannot be bypassed by changing an identifier.

## 8. Delivery sequence

1. **Decision gate:** select hosting topology and identity provider; record an ADR.
2. **Identity foundation:** user lifecycle, provider mapping, session store, recovery and MFA policy.
3. **Authorization foundation:** permission registry, role bindings, scope checks, deny-by-default middleware.
4. **Audit foundation:** structured event model, protected persistence, retention and review.
5. **Protected pilot:** one low-risk read-only admin endpoint behind authorization.
6. **Sensitive operations:** introduce writes individually with negative tests and audit coverage.
7. **Android integration:** PKCE, secure credential storage and device revocation.

No step is complete from documentation alone. Each needs implementation evidence, tests, staging verification and human review.

## 9. Explicit non-goals

- No identity provider is selected here.
- No production credentials or real user roles are created.
- No custom password hashing or home-grown OAuth implementation is authorized.
- No admin API is enabled by this architecture document.
