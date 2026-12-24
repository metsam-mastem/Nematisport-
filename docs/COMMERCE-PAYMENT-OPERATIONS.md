# Nematisport Local Commerce Operations

## Local persistence

SQLite stores products, variants, orders, order-item snapshots, payment ledger entries and audit events. The schema initializes automatically on first server use.

## Supported public checkout

POST /api/checkout/requests records a pending purchase request. It reads product identity, price and stock from SQLite, creates immutable line snapshots, and does not reserve or decrement inventory. It is not a payment or confirmed-order operation.

The legacy POST /api/checkout/orders route is disabled (HTTP 410). Its previous behavior decremented stock immediately, while the public payment, cancellation, expiry and release lifecycle was incomplete. Do not enable a reservation workflow until all transitions are implemented and covered by tests.

## Catalogue activation

Products and variants are not automatically imported from Telegram draft data. Historical prices and stock are unverified. Verify current currency, price, stock, sizes, product naming and image rights before activating a product.

## Payments

External payment initiation and callbacks are disabled in local-only mode. Payment gateways require a publicly reachable HTTPS callback URL; a loopback-only server cannot receive gateway callbacks. Never mark an order paid based on a browser redirect or user-provided claim.

## Remaining operational controls

- Add authenticated local administration for product, variant and inventory management.
- Add a reviewed catalogue import workflow.
- Add database backup/restore and integrity checks.
- Re-enable payment adapters only with a public callback endpoint and end-to-end sandbox verification.
- Add audit review and order lifecycle controls before multi-user use.
