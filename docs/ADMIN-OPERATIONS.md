# Administrator Operations

## First administrator bootstrap

There is no default administrator, shared password, or browser-based admin self-promotion.

1. Configure the OIDC provider and database path in the deployment secret manager.
2. Sign in once using the exact identity that should become the first administrator. This creates a customer-only local account keyed by the exact OIDC issuer and subject.
3. On a trusted deployment shell with direct access to the private SQLite database, set the exact issuer and subject from the identity-provider record. Do not identify the account by email.
4. Run the bootstrap command only after reviewing the target identity:

   `node scripts/bootstrap-admin.mjs`

   The default is a dry-run and makes no changes. To execute, require both the explicit `--confirm` flag and the exact confirmation environment value `NEMATI_BOOTSTRAP_FIRST_ADMIN`.
5. The script refuses to run if an active global administrator already exists, if the external identity is unknown, or if the account is suspended. If every previous administrator is suspended/disabled, it revokes stale admin bindings before assigning the replacement, preventing reactivation of an old account from silently restoring global access. It writes audit events and revokes existing sessions so the new role is loaded on the next sign-in.
6. Remove bootstrap environment values from the shell and deployment environment immediately after use.

Required one-time environment values:
- `NEMATI_ADMIN_BOOTSTRAP_ISSUER`
- `NEMATI_ADMIN_BOOTSTRAP_SUBJECT`
- `NEMATI_ADMIN_BOOTSTRAP_CONFIRM=NEMATI_BOOTSTRAP_FIRST_ADMIN`

Never commit these values, use email matching, expose the script through a public API, or run it against an unverified database path.

## Administrator console

- `/admin`: system-wide administrator entry point.
- `/admin/users`: account listing and scoped role management.
- `/admin/audit`: recent audit events.
- `GET /api/admin/users`: requires `roles:read`.
- `GET /api/admin/audit`: requires `audit:read`.
- `POST /api/admin/users/{userId}/roles`: requires `roles:assign`.
- `DELETE /api/admin/users/{userId}/roles`: requires `roles:revoke`.
- `POST /api/admin/users/{userId}/suspend`: requires `account:suspend`.

Normal role management can grant customer and scoped manager roles. It deliberately refuses to grant another admin. Admin bootstrap remains an operator-only, one-time operation. All mutation APIs require same-origin requests and a valid server-resolved session.

## Role assignment boundaries

- Customer: no organizational scope; own account and own resources only.
- Manager: one explicit division/location scope; server checks the scope on each protected resource operation.
- Admin: global scope only; never assigned from client payloads or provider claims.
- Self-role changes and self-suspension are denied.
- Role changes and suspension revoke the target's active sessions.
- Audit events record actor, target, role, scope and outcome without storing session tokens.
