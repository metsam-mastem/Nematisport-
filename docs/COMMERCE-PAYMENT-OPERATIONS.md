# Nematisport Commerce & Payment Operations

## Implemented foundation
- Product and variant tables with Toman integer prices and stock quantities.
- Public read-only catalogue access for active products and active variants.
- Server-only order, order-item and payment ledger tables.
- Atomic order-creation RPC: locks variants, validates available stock, reserves inventory and writes immutable item snapshots.
- Hashed-IP database rate limits: 5 order-creation attempts and 10 payment-initiation attempts per 15 minutes; raw IP addresses are not persisted.
- Checkout order API: validates same-origin requests and delegates price/stock calculation to the database.
- Zarinpal request and callback routes; amount is read from the server-side order record, never trusted from the browser.
- Zarinpal adapter stores canonical amounts in Toman and converts to Rial (×10) for both request and verification, separate sandbox/production endpoints, HTTPS callbacks, authority validation and server-side verification.

## Required Vercel Preview environment variables
- `SUPABASE_SERVICE_ROLE_KEY`: server-only Supabase service key. Never expose it to browser code.
- `APP_BASE_URL`: canonical public Preview URL, including HTTPS.
- `ZARINPAL_MERCHANT_ID`: merchant identifier issued to the merchant account.
- `ZARINPAL_SANDBOX=true`: keep preview in sandbox mode.

The public Supabase URL and publishable key are already configured for the earlier inquiry flow. They are not sufficient for privileged order and payment operations. Do not copy the service key into Git, client bundles, logs or chat.

## Checkout API
`POST /api/checkout/orders`

Example request:
```json
{
  "customerName": "Customer Name",
  "phone": "09120000000",
  "email": "customer@example.com",
  "address": "Delivery address",
  "notes": "",
  "items": [{ "variantId": "00000000-0000-0000-0000-000000000000", "quantity": 1 }]
}
```

The server derives product names, SKU and prices from the database. Client-supplied prices are not accepted. The database locks variants and reserves stock within the order-creation transaction. Application amounts are stored in Toman; Zarinpal receives Rial (`amount_toman * 10`) on both request and verify calls.

## Zarinpal API
- `POST /api/payments/zarinpal/request` with `orderId` and a UUID `idempotencyKey`.
- Redirect the shopper to the returned `paymentUrl`.
- Zarinpal returns to `GET /api/payments/zarinpal/callback`.
- Callback `Status=OK` is only a candidate. The server verifies the authority and exact stored amount with Zarinpal before marking the order paid.
- Callback retries for already-paid records return the existing success state.

Zarinpal request/verify protocol reference: https://github.com/ZarinPal/ZarinPal-node-SDK and https://www.zarinpal.com/docs/

## Additional Iranian providers
Provider adapters should implement the same contract: create request, parse callback, verify transaction, return provider reference. Planned adapters: IDPay, Zibal, PayPing, Vandar, SEP (Saman), Behpardakht Mellat and Pasargad. Each requires its own merchant credentials and onboarding; do not activate a provider without credentials and sandbox verification.

## Remaining production gates
- Configure server-only Supabase service key in Vercel Preview.
- Configure a valid Zarinpal sandbox merchant ID and run a complete sandbox transaction.
- Add request throttling/bot controls to public checkout endpoints before public production use.
- Add admin authentication and role-based management UI before enabling product editing or order operations.
- Add stock release/refund reconciliation for abandoned, cancelled and refunded orders.
- Confirm delivery/shipping pricing, tax/legal details, return policy and merchant onboarding.
- Production credentials and production target remain disabled until merchant acceptance and end-to-end verification.

## Currency
All catalogue and order amounts are integer Toman values. Zarinpal v4 request/verify amounts are sent as Rial (`Toman × 10`); the adapter does not send a `currency` field. Never mix Rial and Toman implicitly.
