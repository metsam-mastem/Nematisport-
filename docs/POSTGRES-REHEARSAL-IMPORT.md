# PostgreSQL Rehearsal Import Engine

**Status:** Implemented behind disposable-target execution guards; CI verification pending.  
**Scope:** Import from a verified SQLite snapshot into an empty, disposable PostgreSQL 15+ database. This is not a production migration or cutover tool.

## Execution contract

1. Generate a new immutable snapshot and manifest with `scripts/snapshot-audit.py`.
2. Run `scripts/migration-preflight.py`; import is blocked unless the report is `PASS` with zero blockers.
3. Use a unique opaque `--run-id`. A run is permanently bound to both the snapshot SHA-256 and manifest SHA-256. A changed input is rejected.
4. Use bounded batches (default 250, maximum 5,000). SQLite rows are read in primary-key order; child line positions are computed over the complete source table before keyset pagination.
5. The source SQLite snapshot is opened read-only inside a stable read transaction. The snapshot and manifest are re-hashed after the read transaction is established. A database-scoped PostgreSQL advisory lock serializes importer executions so two different run IDs cannot race against the same empty target. Each PostgreSQL batch, its per-row quarantine records, and its checkpoint are committed in one transaction. A process interruption therefore resumes after the last committed batch.
6. Each row is isolated by a savepoint. A constraint/type failure is quarantined with table name, a one-way source reference, SQLSTATE and a fixed error class. Source values, PII and raw database error messages are not persisted.
7. Import order follows foreign-key dependencies. The target column contract is checked completely before each table import. Existing target application tables must be empty when a new run is created. Existing runs can resume only with the exact same source fingerprints.

## Safety gates

The CLI refuses writes unless all conditions hold:

- `--apply` and `--allow-disposable-target` are both present.
- `NODE_ENV=test`.
- `NEMATISPORT_MIGRATION_TARGET_CLASS=disposable`.
- `NEMATISPORT_MIGRATION_ENABLE=1`.
- `DATABASE_URL` points to loopback.
- The database name exactly matches `NEMATISPORT_MIGRATION_EXPECTED_DATABASE`.

These checks are defense-in-depth, not proof that an operator's local database contains no valuable data. Use only a newly provisioned disposable database.

## CI invocation

The PostgreSQL integration workflow provisions PostgreSQL 15 as a disposable service and runs the importer tests after applying and verifying the target schema.

The direct CLI shape is:

```sh
npm run db:migration-import -- \
  --snapshot /path/to/snapshot.sqlite \
  --manifest /path/to/manifest.json \
  --run-id rehearsal-unique-id \
  --batch-size 250 \
  --apply --allow-disposable-target
```

The CI workflow supplies the required environment attestation. Do not copy its disposable-target environment values into a production environment.

## Not implemented by this component

- Production provider provisioning or credentials.
- Live production snapshot creation or inspection.
- Incremental change capture while SQLite remains writable.
- Dual-write, shadow-read comparison, cutover, rollback or deletion of SQLite.
- Automatic remediation or silent skipping of quarantined rows.

A completed rehearsal with rejects is still a completed import run, not an accepted migration. Acceptance requires zero unresolved quarantine records and independent source/target reconciliation.
