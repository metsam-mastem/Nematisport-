# Local-first Cart and Checkout Request

## Integration status

This package is integrated as a local-first cart and purchase-request flow. It is not a payment gateway integration and does not create a confirmed paid order.

## Data flow

1. The store lists only products and variants marked active in the local SQLite catalogue.
2. The browser stores cart presentation state in localStorage. Names, prices and subtotals in localStorage are untrusted display values.
3. Checkout submits only variant IDs, quantities, customer contact details and a UUID idempotency key.
4. The server validates the request, applies a persistent rate limit and reads product names, prices and stock from SQLite.
5. The server writes a purchase-request record and immutable item snapshots in one SQLite transaction.
6. The request receives pending_confirmation. Inventory is checked but is not reserved or decremented.
7. Sales staff must confirm price, stock and delivery terms separately. External payment remains disabled in local-first mode.

## Important boundaries

- Never trust browser-supplied prices, product names or totals.
- Telegram catalogue references are not purchasable variants. They remain enquiry-only until verified products and real UUID variant records are activated in SQLite.
- The purchase-request endpoint is /api/checkout/requests.
- The existing /api/checkout/orders endpoint is a different workflow: it reserves stock and creates a pending-payment order. Do not call it from this cart until payment, cancellation, expiry and reservation-release workflows are operational.
- No payment request is sent to Zarinpal. The current local-only payment endpoints intentionally return 503.
- The uploaded Admin page and Supabase admin API were intentionally excluded. The uploaded UI used a client-exposed shared access code (including a fallback code), and the API's server-side access-code check was optional. This is not an authorization boundary. Do not expose order data until server-enforced authentication, role checks, session expiry, CSRF/origin policy and audit logging are implemented.

## Storage

SQLite creates cart_checkout_requests and cart_checkout_request_items on database initialization. The request table uses a unique idempotency key. Item rows preserve the server-calculated product name, SKU, size, color, unit price, quantity and line total.

Requests do not decrement stock. Stock may change between request creation and sales confirmation; it must be revalidated before accepting or fulfilling a request.

## Verification

Run npm run test, npm run typecheck, npm run lint and npm run build.

The SQLite unit test verifies that:
- duplicate variant lines are aggregated;
- totals use the SQLite price;
- repeated idempotency keys return the original request;
- stock is not decremented.

Manual browser verification should cover Persian RTL and English LTR, cart persistence after reload, quantity changes/removal, empty cart, invalid/inactive variant, insufficient stock, duplicate submission and responsive drawer behavior.

## Not yet delivered

- Authenticated admin/order management.
- Inventory reservation, order acceptance, expiry and release.
- Shipping calculation and fulfillment.
- Customer notifications.
- Payment gateway activation and callback reconciliation.
- Verified media/product imagery for locally seeded variants.
