# Customer Ownership and Manager Scope Contract

## Ownership source

The authenticated principal is resolved from the opaque session cookie against the local identity database. The internal user ID is the only owner key used by customer data reads.

- Browser payloads must never supply customer_user_id.
- Checkout and inquiry creation attach the current session subject only after the server checks the customer permission.
- Guest checkout and inquiry submission remain supported and store a null owner.
- Historical records remain unowned. Never attach them using email or phone matching.
- Idempotency fingerprints include the authenticated owner when present; a request key cannot be replayed across two accounts.

## Persisted fields

| Table | Field | Purpose |
|---|---|---|
| commerce_orders | customer_user_id | Owner of a finalized order |
| cart_checkout_requests | customer_user_id | Owner of a checkout request |
| order_inquiries | customer_user_id | Owner of an inquiry |
| commerce_order_items | scope_id_snapshot | Product category at order time |
| cart_checkout_request_items | scope_id_snapshot | Product category at request time |
| order_inquiries | scope_id | Operational inquiry queue |

The migrations are additive and nullable. Existing guest rows continue to work and do not receive invented owners.

## Customer read APIs

- GET /api/account/orders
- GET /api/account/requests
- GET /api/account/inquiries

Each endpoint requires the matching self permission and filters by the server-resolved user ID. No user ID query parameter is accepted.

## Manager read APIs

- GET /api/manager/orders
- GET /api/manager/requests
- GET /api/manager/inquiries

Manager scope IDs exactly match product category values. Current inquiry mappings:
- apparel_custom → sportswear
- print_job → print
- wholesale → wholesale

A manager sees only line items whose category snapshot matches one of their active role bindings. For mixed-category carts, the response contains only the manager's matching lines and their scoped subtotal. It omits the full cross-category subtotal and other managers' line items.

## Operational constraints

- Category changes do not rewrite historical scope snapshots.
- New categories require a deliberate scope mapping and manager-role assignment.
- Managers cannot use a category name supplied by the browser to expand their access.
- Admin read access is separate from the manager-scoped APIs.
- APIs return no-store responses for personal and operational records.
- Owner/scope tests cover cross-account isolation, mixed-cart filtering, idempotency replay and schema migration.

This contract is enforced by server-side SQL filters and covered by automated ownership/scope tests.
