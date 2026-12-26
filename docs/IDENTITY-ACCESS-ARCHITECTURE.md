# Nemati Identity & Access Architecture

**Status:** OIDC web sign-in, persistent identity, revocable sessions, RBAC, operator bootstrap and admin governance are merged. Customer ownership links and manager resource-scope filters are implemented in this workstream.
**Scope:** Public web, customer account, manager workspace, administrator console, future Android client.

## Entry points

| Environment | Route | Required access |
|---|---|---|
| Unified gateway | /portal | Public navigation |
| Sign-in | /login | OIDC |
| Customer account | /account | Customer session |
| Customer orders | GET /api/account/orders | orders:read:self + ownership |
| Customer requests | GET /api/account/requests | orders:read:self + ownership |
| Customer inquiries | GET /api/account/inquiries | inquiries:read:self + ownership |
| Manager workspace | /manager | Scoped manager or global admin |
| Manager requests | GET /api/manager/requests | orders:read:scope + product-category scope |
| Manager orders | GET /api/manager/orders | orders:read:scope + product-category scope |
| Manager inquiries | GET /api/manager/inquiries | inquiries:read:scope + inquiry scope |
| Administrator console | /admin | Global admin |
| Admin users | /admin/users | roles:read |
| Admin audit | /admin/audit | audit:read |

Every protected page and API independently validates the server session and permission. A URL is never proof of authorization.

## Identity and ownership model

- External identity: exact OIDC issuer + immutable provider subject; never link by email.
- Customer owner: internal identity user ID assigned only from a server-resolved session, never from request JSON.
- Session: opaque random token; only SHA-256 digest persisted.
- Order/request owner columns are nullable to preserve guest checkout. Historical guest records remain unowned.
- Role binding: customer, manager or admin plus optional scope.
- Product line scope: snapshot of the product category at order/request creation time.
- Inquiry scope mapping: apparel_custom → sportswear; print_job → print; wholesale → wholesale.
- Manager list queries return only line items within that manager's assigned scopes and calculate a scope-only subtotal; they do not disclose the full mixed-cart total or other departments' lines.

## Roles and boundaries

| Role | Scope | Typical capabilities |
|---|---|---|
| Customer | Own account | Own profile, own orders, own requests, own inquiries |
| Manager | Exact product-category scope | Scoped orders, requests, inquiries, production and reports |
| Admin | Global | Role assignment, staff management, settings, audit and cross-scope operations |

New OIDC identities receive customer-only access. Manager/admin access is never inferred from email or provider claims. Manager scope IDs must exactly match the product category values stored in the catalog. Initial business scope examples: sportswear, print, wholesale; additional categories such as martial-arts or banner-print can be added as catalog categories and then assigned as scopes.

## Authentication protocol

Web uses generic OIDC Authorization Code + PKCE S256 with per-login state and nonce. Provider discovery and ID-token validation use openid-client. Production issuer and callback must use HTTPS. The callback validates issuer, signature, expiry, state, nonce and PKCE before creating the local identity/session. The browser cookie is HttpOnly, Secure in production and SameSite=Lax. Logout revokes the database session.

Android must use a separate public-client registration with Authorization Code + PKCE through the system browser; never embed a confidential client secret.

## Authorization and data rules

- Deny by default; authorize on the server for every protected API and mutation.
- Customer reads always filter by the authenticated internal user ID.
- Checkout and inquiry creation attach the owner ID only from a verified customer session. Guest submissions remain owner-null.
- Customer idempotency fingerprints include the authenticated owner ID; the same idempotency key cannot be replayed across accounts.
- Manager reads filter by assigned category snapshots and return only scoped line items and subtotals.
- Mixed-category requests are supported; each manager sees only their own lines.
- Do not trust role, user ID, scope, price, owner ID or status from a browser payload.
- Role changes and suspension revoke all active sessions.
- Admin bootstrap is a one-time trusted-shell operation; normal web APIs cannot grant admin.

## Operational boundary

The current workstream adds account-owned order/request/inquiry reads and scope-filtered manager queues. Existing guest records are not automatically attached to users. Payment, fulfillment, inventory adjustment, manager mutation workflows, account recovery, MFA, Android login and additional business API guards remain separate implementation phases.


## Manager operational mutations

- Request review is line-level: pending → accepted/rejected. Parent status is recomputed.
- Inquiry lifecycle: pending → in_review → quoted → accepted → completed, with rejection branches.
- Production lifecycle: pending → queued → in_production → quality_check → ready → dispatched.
- Production cannot start until the payment subsystem has marked the parent order paid.
- Each mutation rechecks the exact line/inquiry scope and the persisted, unrevoked actor session inside the database transaction, validates the allowed transition, records actor and time, and writes an audit event.
- A manager never receives global request state for a mixed-scope cart; the manager read model returns scope-local state and subtotal.
