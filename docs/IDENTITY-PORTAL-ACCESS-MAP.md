# Identity, Access and Portal Map

## Canonical entry points

| Surface | Route | Allowed identity | Data boundary |
|---|---|---|---|
| Identity gateway | `/portal` | Public entry; content is role-filtered | Shows only portals authorized by the current server session |
| Sign-in | `/login` | Public | OIDC Authorization Code + PKCE; first successful sign-in creates a customer account |
| Customer workspace | `/account` | Active customer or higher role | Own checkout requests, orders and inquiries only |
| Manager workspace | `/manager` | Manager with at least one active scope; global admin can enter | Rows and line items filtered by assigned product/business scope |
| Administrator workspace | `/admin` | Global admin only | Global user, role and audit administration |
| User management | `/admin/users` | Global admin with `roles:read` | Account directory; role changes and suspension are separately authorized |
| Audit workspace | `/admin/audit` | Global admin with `audit:read` | Security and administration events |

## Roles and authority

- **Customer** is assigned automatically on first successful OIDC sign-in. It grants self-service only.
- **Manager** is an explicit scoped grant, for example `sportswear` or `print`. Every manager read must pass a scope check and database query filtering.
- **Admin** is global and must have a null scope. No public registration, provider claim, client form or normal role API can grant it.
- First admin is provisioned only after the target identity has completed OIDC sign-in, from a trusted deployment shell using the one-time bootstrap procedure in [ADMIN-OPERATIONS.md](./ADMIN-OPERATIONS.md).
- Self role changes and self suspension are denied. Role changes and suspension revoke existing sessions.

## User access journeys

### New customer
1. Open `/portal` or `/login`.
2. Continue through the configured OIDC provider.
3. The callback validates state, nonce, PKCE and issuer; account linking uses the exact issuer + subject pair, never email matching.
4. A customer-only account and opaque revocable session are created.
5. The gateway shows the customer workspace.

### Manager
1. An administrator signs in and opens `/admin/users`.
2. The administrator assigns the manager role with one explicit scope identifier.
3. Existing target sessions are revoked.
4. The manager signs in again and sees the manager workspace.
5. Manager API queries return only rows and order lines within assigned scopes.

### First administrator
1. Complete OIDC sign-in for the intended identity.
2. On the trusted server, verify the exact OIDC issuer and subject.
3. Run the documented dry-run, then explicitly confirm the one-time bootstrap.
4. The bootstrap refuses if an active global admin already exists and writes an audit event.
5. Remove temporary bootstrap environment values.

## Enforcement rules

- UI filtering is navigation assistance, never the security boundary.
- Every protected page and API resolves the opaque server-side session and checks permissions.
- Customer reads are owner-filtered; manager reads are scope-filtered; admin reads are global only for explicit admin permissions.
- Never accept role, owner ID, scope ID or actor identity as authority from client payloads. Scope and actor are derived from the verified session.
- Do not expose session tokens, OIDC code verifiers, raw provider tokens or secrets in logs/audit payloads.
- Use `Cache-Control: no-store` on identity and administrative responses.
- Keep payment capture, refunds, irreversible order transitions and privileged role elevation behind separately reviewed workflows.

## Known rollout boundaries

- OIDC is implemented, but deployment requires valid provider settings and callback registration.
- First admin must be bootstrapped by the operator; no admin credentials are pre-seeded.
- Guest checkout/inquiry intake remains available for public conversion. When a signed-in customer submits, ownership is bound to the server session; a client cannot choose another owner.
- Manager workspace currently provides scoped read surfaces; privileged workflow mutations need separate route-level permissions and audit events.
- Account recovery, MFA/step-up authentication, Android-native sign-in and complete resource-level guards for every future business endpoint remain separate delivery items.
