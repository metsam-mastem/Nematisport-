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
