# Nemati Access Map

## User navigation

/ → /portal → /login → /account

- Public visitors may browse the storefront and submit guest requests.
- OIDC sign-in creates a customer-only account on first successful login.
- Customer account data is filtered by the immutable internal user ID.
- Guest submissions have no account owner and are not exposed in a customer account.

## Staff navigation

/portal → /login → /manager

Managers receive explicit scope bindings. A scope ID must exactly match a product category stored in the catalog, for example sportswear, print or wholesale.

Manager read endpoints:
- GET /api/manager/requests
- GET /api/manager/orders
- GET /api/manager/inquiries

For mixed-category requests/orders, each manager receives only matching line items and a subtotal for those lines, not the full cross-department total.

## Administrator navigation

/portal → /login → /admin
/admin/users
/admin/audit

Only a global admin may enter the administrator console. The first admin is created by a one-time trusted-shell bootstrap after that exact OIDC identity has signed in. Normal role APIs cannot grant admin.

## Customer data endpoints

- GET /api/account/requests
- GET /api/account/orders
- GET /api/account/inquiries

Every endpoint resolves the opaque session from SQLite and filters records by the server-side session subject. User IDs supplied in query strings or JSON are never used as ownership evidence.

## Permission flow

Browser → Session cookie → SQLite session lookup → Active account → Role binding → Permission → Owner/scope filter → Response

A missing or invalid session returns 401. An authenticated principal without the required permission receives 403. Every data response uses no-store caching.

## Data migrations

Existing commerce and inquiry tables receive additive nullable owner/scope columns. Existing guest records remain unowned; new authenticated requests receive an owner from the server session. Product category is snapshotted per line so later catalog changes do not silently transfer historical work between manager scopes.

## Must not

- Do not use email matching to attach historical orders to a user.
- Do not accept customer_user_id, manager scope, owner ID or role from a browser payload.
- Do not expose a full mixed-cart total or another department's lines to a scoped manager.
- Do not use a hidden admin URL or shared password as an access control.
- Do not treat a guest request as an authenticated account order.
