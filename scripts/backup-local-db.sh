#!/usr/bin/env bash
# Nematisport — backup local SQLite (OPS-01)
# Usage: ./scripts/backup-local-db.sh [output-dir]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB_PATH="${NEMATISPORT_DB_PATH:-$ROOT/.local-data/nematisport.sqlite}"
OUT_DIR="${1:-$ROOT/.local-data/backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="$OUT_DIR/nematisport-$STAMP.sqlite"

if [[ ! -f "$DB_PATH" ]]; then
  echo "ERROR: database not found at $DB_PATH" >&2
  echo "Set NEMATISPORT_DB_PATH or create data first." >&2
  exit 1
fi

mkdir -p "$OUT_DIR"

if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$DB_PATH" ".backup '$DEST'"
else
  echo "WARNING: sqlite3 CLI unavailable; stop all application writes before fallback copy." >&2
  cp -f "$DB_PATH" "$DEST"
  [[ -f "${DB_PATH}-wal" ]] && cp -f "${DB_PATH}-wal" "${DEST}-wal" || true
  [[ -f "${DB_PATH}-shm" ]] && cp -f "${DB_PATH}-shm" "${DEST}-shm" || true
fi

if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$DEST" > "${DEST}.sha256"
elif command -v shasum >/dev/null 2>&1; then
  shasum -a 256 "$DEST" > "${DEST}.sha256"
else
  echo "WARNING: no SHA-256 utility found; checksum sidecar was not created." >&2
fi

echo "Backup written: $DEST"
ls -lh "$DEST" "${DEST}.sha256" 2>/dev/null || true
