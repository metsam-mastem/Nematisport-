# Nemati Identity & Access Architecture

**Status:** OIDC web sign-in, persistent identity, revocable sessions, RBAC, operator bootstrap and admin governance are merged. Customer ownership links, manager resource-scope filters and role-aware portal navigation are implemented in this workstream.
**Scope:** Public web, customer account, manager workspace, administrator console, future Android client.

## Entry points

| Environment | Route | Required access |
|---|---|---|
| Unified gateway | `/portal` | Public entry; visible portals are role-filtered |
| Sign-in | `/login` | Public OIDC sign-in |
| OIDC start/callback | `/api/auth/login`, `/api/auth/callback` | Public start; callback requires one-time state and provider response |
| Customer account | `/account` | Active customer session |
| Customer orders/requests/inquiries | `GET /api/account/{orders,requests,inquiries}` | Self permission + server-derived ownership |
| Manager workspace | `/manager` | Manager with at least one scope, or global admin |
| Manager requests/orders/inquiries | `GET /api/manager/{requests,orders,inquiries}` | Scope permission + catalog category scope |
| Administrator console | `/admin` | Global admin |
| Admin users/audit | `/admin/users`, `/admin/audit` | `roles:read` / `audit:read` |
| Sign out | `POST /api/auth/logout` | Revokes current session and clears cookie |
| Denied | `/forbidden` | Public explanation |

Every protected page and API independently validates the server session and permission. A URL is never proof of authorization.

## Identity and ownership model

- External identity: exact OIDC issuer + immutable provider subject; never link by email.
- Customer owner: internal identity user ID assigned only from a server-resolved session, never from request JSON.
- Session: opaque random token; only SHA-256 digest persisted.
- Order/request owner columns are nullable to preserve guest checkout. Historical guest rows remain unowned; never attach them by email or phone.
- Role binding: customer, manager or admin plus optional scope.
- Product line scope: snapshot of product category at order/request creation time.
- Inquiry scope mapping: `apparel_custom → sportswear`; `print_job → print`; `wholesale → wholesale`.
- Manager list queries return only rows and line items within assigned scopes and calculate a scope-only subtotal; they do not disclose the full mixed-cart total or other departments' lines.

## Roles and boundaries

| Role | Scope | Typical capabilities |
|---|---|---|
| Customer | Own account | Own profile, own orders, own requests, own inquiries |
| Manager | Exact product-category scope | Scoped orders, requests, inquiries, production and reports |
| Admin | Global | Role assignment, staff management, settings, audit and cross-scope operations |

New OIDC identities receive customer-only access. Manager/admin access is never inferred from email or provider claims. Manager scope IDs must exactly match product category values stored in the catalog, such as `sportswear`, `print` and `wholesale`; new categories can be added to the catalog and then assigned as scopes.

## Authentication protocol

Web uses generic OIDC Authorization Code + PKCE S256 with per-login state and nonce. Provider discovery and ID-token validation use `openid-client`. Production issuer and callback must use HTTPS. The callback validates issuer, signature, expiry, state, nonce and PKCE before creating the local identity/session. The browser cookie is HttpOnly, Secure in production and SameSite=Lax. Logout revokes the database session.

Android must use a separate public-client registration with Authorization Code + PKCE through the system browser; never embed a confidential client secret.

## Authorization and data rules

- Deny by default; authorize on the server for every protected API and mutation.
- Customer reads always filter by the authenticated internal user ID.
- Checkout and inquiry creation attach owner ID only from a verified customer session. Guest submissions remain owner-null.
- Customer idempotency fingerprints include the authenticated owner ID; the same idempotency key cannot be replayed across accounts.
- Manager reads filter by assigned category snapshots and return only scoped line items and subtotals.
- Mixed-category requests are supported; each manager sees only their own lines.
- Do not trust role, user ID, scope, price, owner ID or status from a browser payload.
- Role changes and suspension revoke all active sessions.
- Admin bootstrap is a one-time trusted-shell operation. It refuses while an active admin exists and retires stale admin bindings belonging to inactive accounts.

## Operational boundary

The merged implementation includes account-owned order/request/inquiry reads, scope-filtered manager queues, role-aware portal navigation, the access map, and manager mutations for request-line review, inquiry lifecycle and payment-gated production progress. Existing guest records remain unowned. Payment capture/callback verification, stock reservation, fulfillment execution, account recovery, MFA, Android login and broader resource-level guards for future business APIs remain separate implementation phases. Manager workflow database invariants are tested; route-level HTTP negative tests for 401/403, invalid Origin and cross-scope identifiers remain open.
