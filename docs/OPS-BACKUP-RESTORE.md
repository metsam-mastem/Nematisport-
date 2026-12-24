# OPS-01 — Local SQLite Backup and Restore

## Scope
Targets the local database configured by `NEMATISPORT_DB_PATH`, defaulting to `.local-data/nematisport.sqlite`.

Does not back up public media, Telegram cache, environment secrets, or local model weights.

## Scripts
- `scripts/backup-local-db.sh [output-dir]`
- `scripts/restore-local-db.sh <backup.sqlite>`

Make scripts executable with `chmod +x scripts/backup-local-db.sh scripts/restore-local-db.sh`.

## Safety requirements
- Stop application writes before using the fallback copy path when the `sqlite3` CLI is unavailable.
- Prefer SQLite's online `.backup` operation where available.
- Restore only while the application is stopped.
- Keep a separate copy of the current database before restore.
- Verify the backup checksum when a checksum file exists.
- Do not run destructive restore drills on production data.

## Restore drill
1. Use a disposable/non-production database.
2. Create a test inquiry or purchase request.
3. Run backup and confirm the SQLite file and SHA-256 sidecar exist.
4. Record relevant row counts.
5. Stop the application and restore the backup.
6. Restart and verify schema, row counts and a representative record.
7. Record date, environment, commands, outcome and operator in release notes.

**Status:** Scripts are supplied by the archive. OPS-01 remains open until the restore drill is actually executed and recorded. These scripts have not been independently proven against the live database.
