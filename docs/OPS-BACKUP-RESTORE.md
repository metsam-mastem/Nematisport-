# Database Backup and Restore Operations

## Scope
These procedures describe safe recovery of the application database. The automated test uses a disposable database and never modifies the configured application database.

## Backup requirements
- Use the SQLite online backup API or the sqlite3 backup command.
- Do not copy the main database, WAL and SHM files independently.
- Generate a SHA-256 sidecar for every backup.
- Store backups outside the application release directory.
- Encrypt backups at rest and restrict access to authorized operators.

## Restore requirements
- Confirm the target database path and maintenance window.
- Create a safety backup before replacement.
- Restore to a temporary path and verify integrity before switching.
- Record source checksum, restored checksum, integrity result and operator.
- Reconcile application health and critical records after restore.

## Verification status
The disposable integration test is available in CI. OPS-01 remains NOT RUN until an operator performs and records a restore drill on the intended hosted deployment and confirms the backup destination, recovery time and recovery point.


## Snapshot audit (pre-migration)

Create a consistent, read-only snapshot and a privacy-preserving audit manifest before any migration rehearsal:

```bash
python3 scripts/snapshot-audit.py /absolute/path/to/nematisport.sqlite /absolute/path/to/new-audit-directory
# or
npm run db:snapshot-audit -- /absolute/path/to/nematisport.sqlite /absolute/path/to/new-audit-directory
```

The output directory must not already exist. The command creates:
- `snapshot.sqlite`: consistent SQLite online-backup artifact, including committed WAL state.
- `manifest.json`: schema fingerprint, table/column/PK/FK/index inventory, per-table row counts and content SHA-256, aggregate content SHA-256, integrity result, snapshot size and SHA-256.

The manifest does not include row values, customer names, phone numbers, addresses, order details, or other application payloads. Snapshot and manifest files are created with owner-only permissions where supported. The command refuses to overwrite an existing output directory and removes partial output on failure.

A PASS means the snapshot passed SQLite integrity and foreign-key checks and its manifest was generated. It does not prove business correctness, data completeness relative to an external source, or PostgreSQL parity. Those require subsequent reconciliation checks.

Run against a verified backup or during an approved maintenance window. Do not send the manifest or snapshot to public issue trackers; the manifest is metadata-only but can still reveal table names, schema shape, and row volumes.
