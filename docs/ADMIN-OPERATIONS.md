# Administrator Operations

## First administrator bootstrap

There is no default administrator, shared password, or browser-based admin self-promotion.

1. Configure the OIDC provider and database path in the deployment secret manager.
2. Sign in once using the exact identity that should become the first administrator. This creates a customer-only local account keyed by exact OIDC issuer and subject.
3. On a trusted deployment shell with direct access to the private SQLite database, set the exact issuer and subject. Do not identify the account by email.
4. Run node scripts/bootstrap-admin.mjs for a dry-run. To execute, require both --confirm and the exact confirmation environment value NEMATI_BOOTSTRAP_FIRST_ADMIN.
5. The script refuses if an active global administrator already exists, if the external identity is unknown, or if the account is suspended. It writes an audit event and revokes existing sessions.
6. Remove bootstrap environment values immediately after use.

## Administrator console

- /admin: global administrator entry point.
- /admin/users: account listing and scoped role management.
- /admin/audit: recent audit events.
- GET /api/admin/users: requires roles:read.
- GET /api/admin/audit: requires audit:read.
- POST /api/admin/users/{userId}/roles: requires roles:assign.
- DELETE /api/admin/users/{userId}/roles: requires roles:revoke.
- POST /api/admin/users/{userId}/suspend: requires account:suspend.

Normal role management can grant customer and scoped manager roles. It deliberately refuses to grant another admin. All mutation APIs require same-origin requests and a valid server-resolved session. Privileged mutations revalidate the persisted session and active account inside the database transaction.

## Manager scopes

Manager scope IDs exactly match catalog product categories. Current inquiry mappings are apparel_custom → sportswear, print_job → print, and wholesale → wholesale. Mixed-category requests are split at the read boundary: a manager sees only their own line items and scoped subtotal.

## Role assignment boundaries

- Customer: no organizational scope; own account and own resources only.
- Manager: one or more explicit product-category scopes; scope is checked on every resource query.
- Admin: global scope only; never assigned from client payloads or provider claims.
- Self-role changes and self-suspension are denied.
- Role changes and suspension revoke active sessions.
- Audit events record actor, target, role, scope and outcome without storing session tokens.


## Manager workflow transitions

### Checkout request line review
- pending → accepted or rejected (terminal)
- The parent request status is recomputed from all lines.
- A manager sees only their own lines and a scope-local status/subtotal; the global request status is not returned by the manager read model.

### Inquiry lifecycle
- pending → in_review or rejected
- in_review → quoted or rejected
- quoted → accepted or rejected
- accepted → completed
- rejected and completed are terminal.

### Production lifecycle
- pending → queued → in_production → quality_check → ready → dispatched
- Production transitions require the parent commerce order to have a verified paid status.
- Managers cannot mark an order paid; payment state is controlled by the payment subsystem.
- Every transition checks the line's immutable product-category scope and writes an audit event.
