#!/usr/bin/env bash
# Nematisport — validated SQLite restore (OPS-01)
# Usage: NEMATISPORT_APP_STOPPED=1 ./scripts/restore-local-db.sh <backup.sqlite>
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB_PATH="${NEMATISPORT_DB_PATH:-$ROOT/.local-data/nematisport.sqlite}"
BACKUP="${1:-}"

if [[ "${NEMATISPORT_APP_STOPPED:-}" != "1" ]]; then
  echo "ERROR: stop the application and set NEMATISPORT_APP_STOPPED=1 before restore." >&2
  exit 1
fi
if [[ -z "$BACKUP" || ! -f "$BACKUP" ]]; then
  echo "Usage: NEMATISPORT_APP_STOPPED=1 $0 <path-to-backup.sqlite>" >&2
  exit 1
fi

BACKUP="$(cd "$(dirname "$BACKUP")" && pwd)/$(basename "$BACKUP")"
BACKUP_DIR="$(dirname "$BACKUP")"
BACKUP_NAME="$(basename "$BACKUP")"

if [[ -f "$BACKUP.sha256" ]]; then
  echo "Verifying checksum..."
  if command -v sha256sum >/dev/null 2>&1; then
    (cd "$BACKUP_DIR" && sha256sum -c "$BACKUP_NAME.sha256")
  elif command -v shasum >/dev/null 2>&1; then
    (cd "$BACKUP_DIR" && shasum -a 256 -c "$BACKUP_NAME.sha256")
  else
    echo "ERROR: checksum exists but no SHA-256 verifier is installed." >&2
    exit 1
  fi
else
  echo "ERROR: checksum sidecar is required for restore." >&2
  exit 1
fi

check_sqlite() {
  if command -v python3 >/dev/null 2>&1; then
    python3 "$ROOT/scripts/sqlite-ops.py" check "$1"
  elif command -v sqlite3 >/dev/null 2>&1; then
    [[ "$(sqlite3 "$1" "PRAGMA integrity_check;")" == "ok" ]]
  else
    echo "ERROR: Python 3 or sqlite3 is required to validate SQLite files." >&2
    return 1
  fi
}

backup_sqlite() {
  local source="$1" destination="$2"
  if command -v python3 >/dev/null 2>&1; then
    python3 "$ROOT/scripts/sqlite-ops.py" backup "$source" "$destination"
  elif command -v sqlite3 >/dev/null 2>&1; then
    if [[ "$source$destination" == *"'"* ]]; then
      echo "ERROR: sqlite3 fallback cannot safely handle apostrophes in paths." >&2
      return 1
    fi
    sqlite3 "$source" ".backup '$destination'"
    check_sqlite "$destination"
  else
    echo "ERROR: Python 3 or sqlite3 is required; restore aborted." >&2
    return 1
  fi
}

check_sqlite "$BACKUP"

DB_DIR="$(dirname "$DB_PATH")"
mkdir -p "$DB_DIR"
DB_DIR="$(cd "$DB_DIR" && pwd)"
DB_PATH="$DB_DIR/$(basename "$DB_PATH")"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
STAGE="$(mktemp "$DB_DIR/.nematisport-restore.XXXXXX.sqlite")"
SAFETY="$DB_PATH.pre-restore.$STAMP"
cleanup() { rm -f "$STAGE"; }
trap cleanup EXIT

cp "$BACKUP" "$STAGE"
check_sqlite "$STAGE"

if [[ -f "$DB_PATH" ]]; then
  echo "Creating a consistent pre-restore safety backup..."
  backup_sqlite "$DB_PATH" "$SAFETY"
  if command -v sha256sum >/dev/null 2>&1; then
    (cd "$(dirname "$SAFETY")" && sha256sum "$(basename "$SAFETY")" > "$(basename "$SAFETY").sha256")
  elif command -v shasum >/dev/null 2>&1; then
    (cd "$(dirname "$SAFETY")" && shasum -a 256 "$(basename "$SAFETY")" > "$(basename "$SAFETY").sha256")
  fi
  echo "Current DB safety copy: $SAFETY"
fi

rm -f "$DB_PATH-wal" "$DB_PATH-shm"
mv "$STAGE" "$DB_PATH"
trap - EXIT
echo "Restored and integrity-checked: $DB_PATH"
echo "Restart the application so it reopens the database connection."
