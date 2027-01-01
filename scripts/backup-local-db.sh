#!/usr/bin/env bash
# Nematisport — consistent SQLite backup (OPS-01)
# Usage: ./scripts/backup-local-db.sh [output-dir]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB_PATH="${NEMATISPORT_DB_PATH:-$ROOT/.local-data/nematisport.sqlite}"
OUT_DIR="${1:-${NEMATISPORT_BACKUP_DIR:-$ROOT/.local-data/backups}}"

if [[ ! -f "$DB_PATH" ]]; then
  echo "ERROR: database not found at $DB_PATH" >&2
  echo "Set NEMATISPORT_DB_PATH or create data first." >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
OUT_DIR="$(cd "$OUT_DIR" && pwd)"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="$OUT_DIR/nematisport-$STAMP-$$.sqlite"
TMP="$(mktemp "$OUT_DIR/.nematisport-backup.XXXXXX.sqlite")"
cleanup() { rm -f "$TMP"; }
trap cleanup EXIT

backup_with_python() {
  python3 "$ROOT/scripts/sqlite-ops.py" backup "$DB_PATH" "$TMP"
}

backup_with_sqlite3() {
  if [[ "$DB_PATH$TMP" == *"'"* ]]; then
    echo "ERROR: sqlite3 fallback cannot safely handle apostrophes in paths; install Python 3." >&2
    return 1
  fi
  sqlite3 "$DB_PATH" ".backup '$TMP'"
  [[ "$(sqlite3 "$TMP" "PRAGMA integrity_check;")" == "ok" ]]
}

BACKEND="${NEMATISPORT_SQLITE_BACKUP_BACKEND:-auto}"
case "$BACKEND" in
  python)
    command -v python3 >/dev/null 2>&1 || { echo "ERROR: python3 is required for the selected backend." >&2; exit 1; }
    backup_with_python
    ;;
  sqlite3)
    command -v sqlite3 >/dev/null 2>&1 || { echo "ERROR: sqlite3 is required for the selected backend." >&2; exit 1; }
    backup_with_sqlite3
    ;;
  auto)
    if command -v python3 >/dev/null 2>&1; then
      backup_with_python
    elif command -v sqlite3 >/dev/null 2>&1; then
      backup_with_sqlite3
    else
      echo "ERROR: install Python 3 or the sqlite3 CLI; unsafe file-copy fallback is disabled." >&2
      exit 1
    fi
    ;;
  *)
    echo "ERROR: unsupported NEMATISPORT_SQLITE_BACKUP_BACKEND=$BACKEND" >&2
    exit 1
    ;;
esac

mv "$TMP" "$DEST"
trap - EXIT

if command -v sha256sum >/dev/null 2>&1; then
  (cd "$OUT_DIR" && sha256sum "$(basename "$DEST")" > "$(basename "$DEST").sha256")
elif command -v shasum >/dev/null 2>&1; then
  (cd "$OUT_DIR" && shasum -a 256 "$(basename "$DEST")" > "$(basename "$DEST").sha256")
else
  echo "ERROR: no SHA-256 utility found; refusing to publish an unverified backup." >&2
  rm -f "$DEST"
  exit 1
fi

echo "Backup written: $DEST"
ls -lh "$DEST" "$DEST.sha256"
