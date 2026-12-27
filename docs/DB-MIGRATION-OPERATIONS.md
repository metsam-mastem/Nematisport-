# SQLite to PostgreSQL Migration Operations

## Scope

This runbook defines the pre-import validation boundary. It does not import data, connect to PostgreSQL, modify SQLite, or enable production cutover.

## Required sequence

1. Produce a verified snapshot and metadata manifest:
   `python3 scripts/snapshot-audit.py SOURCE.sqlite NEW_OUTPUT_DIRECTORY`
2. Validate the snapshot against the PostgreSQL target type contract:
   `python3 scripts/migration-preflight.py NEW_OUTPUT_DIRECTORY/snapshot.sqlite NEW_OUTPUT_DIRECTORY/manifest.json`
   or `npm run db:migration-preflight -- NEW_OUTPUT_DIRECTORY/snapshot.sqlite NEW_OUTPUT_DIRECTORY/manifest.json`
3. Resolve every blocker and repeat both steps against a newly generated snapshot.
4. Only after a clean preflight, prepare a separate import rehearsal on an isolated PostgreSQL database.

## Preflight checks

- Snapshot SHA-256 must match the audit manifest.
- All ten application tables must be present; unexpected tables are reported.
- Required target columns and non-null values are checked.
- SQLite dynamic storage classes are checked against PostgreSQL target types:
  - BIGINT values must be signed 64-bit integers.
  - INTEGER values must fit signed 32-bit range.
  - BOOLEAN source values must be 0 or 1.
  - TIMESTAMPTZ values must be ISO-8601 strings with an explicit UTC offset. Naive timestamps are blockers; no implicit timezone is assumed.
  - JSONB values must be valid JSON, with duplicate object keys and NUL characters rejected.
  - TEXT target values must be text storage values.
- SQLite integrity and foreign-key checks are repeated on the supplied snapshot.
- The two target-only line-position columns are derived deterministically:
  - `commerce_order_items.line_position`: row number partitioned by `order_id`, ordered by `created_at, id`, minus one.
  - `cart_checkout_request_items.line_position`: row number partitioned by `request_id`, ordered by `created_at, id`, minus one.

## Privacy and output

The report contains issue codes, counts, table/column names, and truncated SHA-256 references to primary-key tuples. It does not include raw customer names, phone numbers, addresses, order details, JSON payloads, or row values. Do not publish snapshots or manifests to public trackers.

## Status interpretation

- `PASS`: the snapshot passed the implemented structural and type preflight rules. This is not a data import or business reconciliation result.
- `FAIL`: one or more blockers exist. Do not start an import rehearsal until they are corrected.
- Production import, dual-write, read cutover, and rollback remain separate gated activities. The preflight tool has no PostgreSQL connection or write path.
