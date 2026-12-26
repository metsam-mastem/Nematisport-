# OPS-01 — Local SQLite Backup and Restore

## Scope
Targets the local database configured by `NEMATISPORT_DB_PATH`, defaulting to `.local-data/nematisport.sqlite`.

Does not back up public media, Telegram cache, environment secrets or other external assets.

## Scripts
- `scripts/backup-local-db.sh [output-dir]`
- `NEMATISPORT_APP_STOPPED=1 scripts/restore-local-db.sh <backup.sqlite>`
- `scripts/sqlite-ops.py` — standard-library SQLite online backup and integrity helper.
- `scripts/test-backup-restore.py` — disposable integration test; run with Python 3.

## Backup behavior
- Uses Python's SQLite online backup API when Python 3 is available; otherwise uses the `sqlite3 .backup` command.
- Does not copy the main database, WAL and SHM files independently.
- Writes to a temporary file, validates with `PRAGMA integrity_check`, then atomically publishes the backup.
- Requires a SHA-256 sidecar; if a checksum utility is unavailable, the script fails instead of publishing an unverified backup.
- The unsafe raw-copy fallback is removed.

## Restore safety
- Stop the application first. Restore refuses to run unless `NEMATISPORT_APP_STOPPED=1` is set.
- Requires and verifies the backup checksum sidecar.
- Validates the source backup and staged restore with `PRAGMA integrity_check`.
- Creates a consistent pre-restore safety backup of the current database before replacing it.
- Removes target WAL/SHM sidecars only after the application-stop confirmation and after validation/safety backup.
- Restart the application after restore.

## Disposable restore drill
Run:

```bash
python3 scripts/test-backup-restore.py
```

The test creates a temporary WAL-mode database, backs it up, mutates the source, verifies that restore requires explicit downtime confirmation, restores the snapshot, checks row contents and integrity, and confirms that a pre-restore safety backup exists. It never touches the configured application database.

**Status:** The scripts and automated disposable integration test are provided. OPS-01 remains open until an operator performs and records a restore drill on the intended Android/Termux deployment and confirms the real database path, backup destination and recovery time.
