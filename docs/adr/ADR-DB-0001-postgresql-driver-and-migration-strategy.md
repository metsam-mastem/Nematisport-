# ADR-DB-0001 — PostgreSQL Driver and Migration Strategy

- **Status:** Accepted for implementation planning
- **Date:** 2026-12-27
- **Decision owners:** Project owner and engineering
- **Scope:** Hosted persistence foundation for Nematisport
- **Related work:** [Issue #120](https://github.com/metsam-mastem/Nematisport-/issues/120), [Issue #121](https://github.com/metsam-mastem/Nematisport-/issues/121)

## Context

The current application uses Node.js 22, Next.js 15 and synchronous `node:sqlite` through `lib/local-db.mjs`. Schema creation and additive column changes execute during database open. The same module owns inquiries, products, variants, orders, checkout requests, payment transaction records, rate-limit counters and audit events. The Docker profile mounts one SQLite file on a persistent volume and is intentionally single-instance.

The product charter explicitly excludes SQLite as the authoritative multi-user production database. The hybrid deployment architecture prohibits multiple application writers against one SQLite file. The hosted provider and database service are not yet selected or provisioned.

## Decision

Adopt the following provider-portable persistence stack:

1. **Driver:** `pg` (node-postgres) as the only PostgreSQL driver.
2. **Migration runner:** `node-pg-migrate`, with reviewed, versioned JavaScript or SQL migrations.
3. **Query model:** parameterized SQL and explicit repository interfaces; no ORM is introduced in this migration.
4. **Connection lifecycle:** one bounded `pg.Pool` per long-lived Node.js process, initialized lazily and closed on process shutdown. Pool capacity is configured per instance and budgeted against the database's total connection limit.
5. **Transaction model:** a checked-out `PoolClient` is used for every statement in a transaction; it is always released in `finally`. `pool.query` is not used to span transaction boundaries.
6. **Migration execution:** run migrations as a separately observable release/deployment step, not as an implicit side effect of web-server startup. Production migration credentials are separate from the application role and have only the DDL privileges required by the migration.
7. **Database compatibility baseline:** PostgreSQL 15 or newer, subject to provider verification.
8. **Application runtime baseline:** Node.js 22.12 or newer, aligned with the repository's Node 22 Docker/CI baseline and current node-pg-migrate requirements.

## Rationale

- `pg` preserves direct SQL control and avoids a broad ORM rewrite of an existing SQL-centric codebase.
- `node-pg-migrate` provides ordered migrations, an advisory migration lock, dry-run support, reversible operations where possible, and an explicit no-transaction option for PostgreSQL commands that require it.
- Keeping the repository SQL-first reduces translation risk for SQLite business logic and makes constraints, locking and transaction behavior explicit.
- A separate migration job prevents every web instance from racing to perform schema changes at startup.
- A bounded pool avoids uncontrolled connection growth as application instances are added.

## Alternatives evaluated

| Option | Decision | Reason |
|---|---|---|
| `pg` + `node-pg-migrate` | SELECTED | Minimal conceptual change, direct SQL, ordered migration runner and advisory lock |
| Drizzle ORM + Drizzle Kit | DEFERRED | Good typed schema/query workflow, but introduces ORM/schema abstraction during an already significant database migration |
| Kysely + separate migration tool | DEFERRED | Strong typed SQL-first query builder; not required for the initial driver/repository migration |
| Prisma | REJECTED for this migration | Larger model/client abstraction and migration rewrite than needed for current SQL-centric repository |
| Continue SQLite as hosted system of record | REJECTED | Conflicts with approved product charter and multi-instance requirements |

This decision does not prevent evaluating Drizzle or Kysely for a future bounded module if measurable benefits justify the additional abstraction.

## Connection and security contract

- Connection string is supplied only through server-side secret configuration; never commit or log it.
- Production TLS must verify the server certificate and hostname. Insecure TLS modes are forbidden in production.
- Pool maximum is explicit and bounded. Total theoretical connections are calculated as `pool_max × maximum_app_instances + migration/monitoring reserve` and must remain below the provider connection limit.
- Set finite connection, idle and statement timeouts; use a shorter lock timeout for migrations.
- Use parameterized query values. Dynamic identifiers must come from a fixed allowlist and identifier-quoting utility, never user input.
- Application database role has no schema DDL privileges. Migration role is separate.
- Database errors and SQLSTATE may be logged; credentials, query parameter values, customer PII and payment data must not be logged.
- No connection details or provider secrets are exposed to browser bundles.

## Migration protocol

Use an expand → migrate → verify → contract sequence:

1. **Expand:** additive, backward-compatible schema changes only. New nullable columns/tables and compatible indexes.
2. **Migrate:** implement repository adapters and controlled dual-read/dual-write only where required. Keep SQLite behavior intact. Run restartable, bounded backfills with durable checkpoints.
3. **Verify:** compare row counts, primary-key coverage, foreign-key/orphan checks, domain invariants, aggregate totals and canonical per-record hashes. Reconcile every discrepancy before cutover.
4. **Cutover:** switch one bounded domain at a time behind an explicit server-side persistence adapter setting. No automatic fallback that can silently split writes between databases.
5. **Rollback window:** preserve SQLite source snapshots and the prior application adapter. Before any writes occur only in PostgreSQL, rollback can switch back after reconciliation. After PostgreSQL-only writes begin, rollback requires reverse replication or a documented export/reconciliation procedure; a simple code rollback is not sufficient.
6. **Contract:** remove SQLite consumers and old schema only in a separate reviewed change after every route/job has migrated and the rollback window has expired.

Destructive schema changes, dropping SQLite, and unverified dual-write behavior are prohibited.

## Migration safety requirements

- Every migration has an explicit purpose, preconditions, postconditions and rollback classification.
- Use a finite `lock_timeout`; do not retry lock failures indefinitely.
- Large backfills run separately from schema migrations in bounded batches with checkpoints, pause/resume and row-level reconciliation.
- Use `CREATE INDEX CONCURRENTLY` for suitable live tables; such migrations must disable the migration transaction and include invalid-index detection/cleanup.
- Add large-table constraints as `NOT VALID` where supported, then validate in a separate controlled step.
- Never combine expand and contract into one deployment.
- Migration dry-run SQL is reviewed and attached to the PR.

## Test and acceptance gates

- PostgreSQL service container in CI using the supported major version.
- Empty-database migration test and repeated-run/idempotency test.
- Upgrade test from the previous schema version.
- Repository contract tests against real PostgreSQL, not only mocks.
- Transaction commit/rollback and connection-release tests.
- Concurrent checkout/reservation and idempotency tests.
- Migration lock contention and timeout behavior.
- Schema drift detection and migration-order checks.
- Backup/restore test plus integrity reconciliation.
- SQLite export/import round-trip with counts, key coverage and checksums.
- Staging cutover and rollback rehearsal before any production change.

## Consequences

Positive:
- Establishes a clear path to shared durable multi-instance persistence.
- Makes database behavior, migration history and transaction boundaries explicit.
- Preserves existing SQLite operation during phased migration.

Costs and constraints:
- Adds `pg` and `node-pg-migrate` dependencies after their versions and lockfile are generated in a reproducible environment.
- Requires PostgreSQL service configuration, credentials, backups and operational monitoring.
- Requires converting synchronous SQLite call sites to asynchronous repository calls.
- Requires careful handling of SQLite/PostgreSQL type and behavior differences.

## Implementation boundary

This ADR records the technology decision and safety contract. It does not provision a provider, add credentials, alter current application persistence, migrate production data or authorize a production cutover. Those remain separate acceptance gates under issue #120.
