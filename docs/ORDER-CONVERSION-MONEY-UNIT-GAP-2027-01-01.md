# Order Conversion and Monetary Unit Compatibility — 2027-01-01

**Component:** NMS-COM-ORDER-QUOTATION-BRIDGE  
**Status:** SCHEMA IMPLEMENTED — quotation conversion remains BLOCKED pending runtime and PostgreSQL parity verification  
**Branch:** `feat/responsive-commerce-experience`

## 1. Verified schema mismatch

The quotation aggregate stores:
- ISO currency code (for example `IRR`).
- Integer amount fields named `*_minor_units`.
- Line-level tax, header tax, discount and shipping.
- A total derived from subtotal minus discount plus tax and shipping.

The existing commerce order schema stores:
- `commerce_orders.subtotal_toman`, `shipping_toman`, `total_toman`.
- A check constraint requiring `total_toman = subtotal_toman + shipping_toman`.
- `commerce_order_items.unit_price_toman` and `line_total_toman`.
- No explicit order currency, tax amount, discount amount or tax breakdown.

These are not equivalent monetary contracts. The quotation sample uses IRR, while existing order columns are denominated in toman. One toman equals ten rials, but conversion must not be implicit or lossy. More importantly, the current order aggregate cannot represent quotation discount and tax independently.

## 2. Conversion decision

**Do not convert an accepted quotation into a commerce order yet.**

A naive mapping would either:
- silently discard tax/discount detail,
- distort line prices to force the order total to match,
- or misstate the currency unit by treating rials as tomans.

Quotation acceptance remains recorded as customer consent. It does not create an order until the monetary contract is normalized.

## 3. Monetary normalization implementation

An additive compatibility migration now introduces explicit `currency_code` and integer `*_minor_units` columns for catalogue variants, commerce orders, order lines, payment transactions, cart checkout requests and request lines. Existing Toman amounts are backfilled to IRR by exact integer multiplication by ten. Legacy `*_toman` fields remain in place. SQLite uses checked columns and reconciliation/currency triggers; PostgreSQL uses `BIGINT`, currency checks and order-total/line-total constraints. Existing SQLite writes are dual-written into the new minor-unit columns during the compatibility period.

This migration does not yet change the public API payload contract, payment provider integration, or activate quotation-to-order conversion. It is an additive persistence layer, not a production cutover.

## 4. Remaining acceptance requirements

1. Add explicit `currency_code` to orders, order items and payment transactions.
2. Add integer amount fields for order subtotal, discount, tax, shipping and total.
3. Add line-level tax and discount allocation where needed; retain immutable price snapshots.
4. Backfill legacy toman values to IRR using exact integer multiplication by ten. Do not use floating-point arithmetic.
5. Keep legacy `*_toman` columns during a compatibility period; dual-write and compare totals.
6. Add constraints for currency consistency, non-negative amounts and exact order-total arithmetic.
7. Update SQLite and PostgreSQL schemas, migration up/down/reapply tests, repository methods, API contracts and payment adapters.
8. Only then add atomic quotation-to-order conversion with a unique quotation reference and idempotency key.

## 5. Synthetic mapping example

All values below are illustrative and must never be treated as a live offer.

| Field | Quotation DEMO | Existing order representation |
|---|---:|---:|
| Currency | IRR | Implicit toman |
| Line subtotal | 255,000,000 IRR | 25,500,000 toman |
| Discount | 5,000,000 IRR | No dedicated field |
| Tax | 0 IRR | No dedicated field |
| Shipping | 0 IRR | 0 toman |
| Quotation total | 250,000,000 IRR | 25,000,000 toman |

The arithmetic conversion of the grand total is exact in this example, but the order schema cannot preserve the 500,000-toman discount as a distinct commercial fact. The line totals therefore do not reconcile to the order total without inventing an allocation.

## 6. Acceptance criteria

- Currency is explicit at every persisted monetary aggregate.
- No floating-point money arithmetic.
- Legacy backfill is deterministic and reversible.
- Order subtotal, discount, tax, shipping and total reconcile exactly.
- Payment provider amount units are documented and contract-tested.
- Duplicate conversion attempts return the same order and never create a second order.
- Conversion is one database transaction: order, order lines, quotation link and audit event commit or roll back together.
- Customer acceptance is a prerequisite; managers cannot impersonate customer consent.

## 7. Current status

- Quotation lifecycle persistence and protected APIs: committed.
- Customer-only decision authorization: committed.
- Inquiry lifecycle synchronization: committed.
- PostgreSQL parity for quotation and monetary tables: NOT RUN.
- Monetary schema migration: IMPLEMENTED in SQLite and PostgreSQL migration sources; runtime verification pending.
- Quotation-to-order conversion: BLOCKED pending this migration.
- Live payment and tax integration: NOT RUN.


## 2027-01-02 verification update — supersedes earlier implementation-pending statements

The additive SQLite and PostgreSQL monetary normalization migrations are now implemented and validated by exact-head CI and PostgreSQL 15 integration. Verified coverage includes exact integer backfill, migration idempotency, constraints/types, SQLite/PostgreSQL parity, rollback/reapply, runtime and transaction integration. See `docs/PROJECT-STATUS.md` and `docs/CHAT-HANDOFF-2027-01-02.md`.

The remaining blocker is no longer the base schema migration. It is the application contract cutover: customer/order/payment read and write paths must consume the normalized currency/minor-unit model; line-level discount/tax allocation and immutable price snapshots must reconcile; then quote acceptance-to-order conversion must be atomic, idempotent and audited. Until these are complete, quotation conversion remains disabled.
