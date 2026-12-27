# Persistence Inventory and SQLite-to-PostgreSQL Mapping

**Document ID:** NMS-DATA-MAP-001  
**Status:** Static source inventory and initial PostgreSQL target migration implemented; production data migration not implemented  
**Baseline:** SQLite schema in lib/local-db.mjs  
**Related:** ADR-DB-0001, issues #120 and #121

## 1. Scope and source inventory

The current schema initializer declares ten application tables. The same module applies additive legacy-column migrations and creates additional indexes. This inventory is derived from checked-in source; it is not a live production database inventory. Production data volume, actual schema drift and deployed SQLite version remain NOT RUN until a real database snapshot is inspected.

| Table | Domain | Primary key | Important relationships | Migration risk |
|---|---|---|---|---|
| order_inquiries | CRM / enquiry | text ID | customer owner reference is external identity text | PII retention and status semantics |
| products | Catalogue | text ID | parent of product variants | publication state and unverified source records |
| product_variants | SKU / price / stock | text ID | FK to products, RESTRICT | inventory consistency, unique SKU |
| commerce_orders | Orders | text ID | customer owner reference; unique order number and idempotency key | financial snapshot and idempotency invariants |
| commerce_order_items | Order lines / production | text ID | FK order RESTRICT; variant SET NULL | line ordering, immutable snapshots, production state |
| payment_transactions | Payment record | text ID | FK order RESTRICT; unique idempotency key | payment audit and reconciliation; provider callbacks disabled |
| rate_limits | Request throttling | composite scope + key hash | none | local SQLite state is not a distributed limiter |
| audit_events | Audit | text ID | polymorphic entity reference | append-only policy, JSON validation and PII minimization |
| cart_checkout_requests | Checkout request | text ID | customer owner reference; unique request number/idempotency key | request lifecycle, no stock reservation semantics |
| cart_checkout_request_items | Request lines / review | text ID | FK request RESTRICT; variant SET NULL | line ordering, review history and snapshot integrity |

## 2. Type mapping policy

| SQLite representation | PostgreSQL target | Policy |
|---|---|---|
| TEXT identifiers | TEXT initially | Preserve legacy IDs byte-for-byte; convert to UUID only after format and collision audit |
| TEXT timestamps | TIMESTAMPTZ | Parse ISO-8601 with explicit timezone; quarantine invalid or timezone-less values |
| INTEGER money fields (*_toman) | BIGINT | Preserve integer units; reject fractional values and overflow; no implicit currency conversion |
| INTEGER quantities/counters | INTEGER or BIGINT | Choose from validated bounds and observed maxima |
| INTEGER boolean (is_active) | BOOLEAN | Accept only 0/1; quarantine other values |
| TEXT payload_json | JSONB after validation | Validate every record first; preserve original text in staging if invalid JSON exists |
| INTEGER reset_at epoch milliseconds | BIGINT | Preserve epoch-millisecond semantics; do not reinterpret as seconds |
| TEXT status/type columns | TEXT + CHECK constraints | Add constraints after distinct-value inventory and exception resolution |

Do not silently convert integer Toman amounts into floating-point values. All monetary calculations remain integer-based. Currency normalization is a separate commercial decision; current legacy columns explicitly represent Toman.

## 3. Constraints and indexes to preserve

- Unique: products.slug, product_variants.sku, commerce_orders.order_number, commerce_orders.idempotency_key, payment_transactions.idempotency_key, cart_checkout_requests.request_number, cart_checkout_requests.idempotency_key.
- Composite primary key: rate_limits(scope, key_hash).
- Foreign keys: variants → products (RESTRICT); order items → orders (RESTRICT); order items → variants (SET NULL); payment transactions → orders (RESTRICT); checkout items → requests (RESTRICT); checkout items → variants (SET NULL).
- Non-negative monetary and inventory constraints, quantity bounds, order total arithmetic invariant, and boolean domain.
- Existing indexes: product/category/status lookup; variants by product; inquiry owner/scope/time; orders owner/time; checkout owner/time; checkout items scope/request; order items scope/order.

The migration must explicitly recreate and validate every required constraint. Do not rely on application validation alone.

## 4. Important behavior differences and gaps

1. **Line order:** current customer/manager list functions use SQLite rowid to order line items. No explicit stable ordinal exists. Add an additive line_position field and backfill from source row order before switching reads. Verify every parent has unique, contiguous positions.
2. **SQLite affinity:** PostgreSQL types are strict. Audit malformed legacy values before loading; do not depend on implicit coercion.
3. **Foreign-key enforcement:** SQLite enables foreign keys at connection open. PostgreSQL enforces declared constraints; orphan checks must precede import.
4. **Transaction behavior:** BEGIN IMMEDIATE serializes writers in SQLite. PostgreSQL requires explicit row locks/conditional updates/unique constraints for inventory reservation and idempotency. Do not translate the old lock statement mechanically.
5. **JSON:** audit_events.payload_json is text today. Validate before casting to JSONB and retain an exception report.
6. **Time:** current timestamps are ISO strings, while rate-limit reset values are epoch milliseconds. Keep these domains separate.
7. **Identity:** customer_user_id, updated_by, production_updated_by and reviewed_by are application identity references without declared FKs. Map them to the verified identity subject contract; do not assume they are UUIDs.
8. **Payment:** payment records exist, but that does not mean payment activation is approved. Preserve records and keep payment callbacks disabled until PAY-01 acceptance.
9. **Audit:** current audit events use polymorphic entity IDs. Do not invent FKs that prevent historical records from surviving entity archival/deletion.

## 5. Migration sequence

### Phase A — Inventory and freeze source contract
- Capture SQLite schema SQL, PRAGMA user_version, table row counts and index definitions.
- Inspect actual SQLite file using a read-only snapshot.
- Record min/max timestamps, distinct status/type values, maximum money/quantity, duplicate unique keys, orphan counts, invalid JSON count and ID format distribution.
- Hash the source snapshot and retain it encrypted with restricted access.

### Phase B — PostgreSQL foundation
- [x] Add versioned initial migration for all ten source tables.
- [x] Preserve text identifiers, Toman BIGINT values, TIMESTAMPTZ timestamps, BOOLEAN activation, JSONB audit payload and BIGINT epoch-millisecond reset values.
- [x] Add dedicated non-negative line_position columns to order and checkout request items with per-parent uniqueness.
- [x] Recreate declared unique keys, foreign keys, check constraints and seven query indexes.
- [x] Verify migration up, idempotent up, down, schema absence, reapply and schema assertions against ephemeral PostgreSQL 15 in CI.
- [ ] Create separate least-privilege app and migration roles for the selected hosted provider.
- [ ] Verify schema drift against a real read-only SQLite snapshot.

### Phase C — Backfill
- Export tables in dependency order: products → variants; inquiries; orders → order items; payment transactions; checkout requests → request items; rate limits; audit events.
- Use deterministic batch boundaries and durable checkpoints.
- Preserve source IDs, monetary integer values, timestamps and snapshot fields.
- Write rejects to a separate encrypted quarantine report; never drop invalid records silently.
- Validate row counts, distinct primary keys, unique keys, FK/orphan checks, line positions, JSON validity and per-domain aggregate totals.

### Phase D — Shadow verification and cutover
- Run read-only repository comparisons against both stores.
- Compare canonical per-record hashes after deterministic field normalization.
- Compare business queries: active products, customer orders, customer inquiries, manager scoped requests/orders and dashboard metrics.
- Stop writes for a controlled cutover window; take final source snapshot; backfill delta; validate; switch one domain at a time.
- Do not silently fall back to SQLite after PostgreSQL writes begin.

### Phase E — Rollback and contract
- Before PostgreSQL-only writes: rollback may restore the old adapter after source snapshot and reconciliation.
- After PostgreSQL-only writes: rollback requires reverse replication or a documented export/delta replay. A code-only rollback is unsafe.
- Keep SQLite read-only and encrypted until the agreed rollback/retention window expires.
- Remove SQLite consumers in separate PRs only after route, job and integration inventories prove no remaining references.

## 6. Required migration evidence

- Source snapshot SHA-256, schema version and row-count manifest.
- Per-table import counts: source, inserted, rejected, reconciled.
- Primary-key, unique-key and FK validation reports.
- Canonical hash comparison and business aggregate comparison.
- Backfill checkpoint history and restart test.
- Application compatibility and concurrency tests.
- Backup restore evidence with measured RPO/RTO.
- Explicit cutover and rollback approval.

## 7. Current status

- Source schema inventory: PASS (static source inspection only).
- Initial PostgreSQL target migration: PASS (10 tables; ephemeral PostgreSQL 15 CI only).
- Migration lifecycle: PASS (up, idempotent up, down, absence assertion and reapply).
- Schema acceptance: PASS (type mapping, FK, unique SKU, amount arithmetic, quantity, line position and JSONB validation).
- Live deployed SQLite schema and production row inventory: NOT RUN.
- PostgreSQL provider/database provisioning and least-privilege hosted roles: NOT RUN.
- Async business repositories and application read/write cutover: NOT RUN.
- Data export/import, row/hash reconciliation and restartable checkpoints: NOT RUN.
- Backup/restore with measured RPO/RTO: NOT RUN.
- Production cutover: BLOCKED pending provider, credentials, backup, staging parity and explicit cutover evidence.

CI evidence: PR #131 merged as `6948ef6ce7adb5f867b11824561661efecd0653d`; CI `52154607250` PASS, Security `52154607196` PASS, PostgreSQL integration `52154607205` PASS. Integration output: `schemaTables=10`, `schema=absent_after_down`, `linePosition/typeMapping/FK/uniqueSku/orderTotal/itemQuantity/itemPosition/jsonb/migrationHistory=PASS`.
