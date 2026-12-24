#!/usr/bin/env bash
# Nematisport — restore local SQLite from a backup (OPS-01)
# Usage: ./scripts/restore-local-db.sh <backup.sqlite>
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB_PATH="${NEMATISPORT_DB_PATH:-$ROOT/.local-data/nematisport.sqlite}"
BACKUP="${1:-}"

if [[ -z "$BACKUP" || ! -f "$BACKUP" ]]; then
  echo "Usage: $0 <path-to-backup.sqlite>" >&2
  exit 1
fi

if [[ -f "${BACKUP}.sha256" ]]; then
  echo "Verifying checksum..."
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum -c "${BACKUP}.sha256"
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 -c "${BACKUP}.sha256"
  else
    echo "ERROR: checksum exists but no SHA-256 verifier is installed." >&2
    exit 1
  fi
fi

mkdir -p "$(dirname "$DB_PATH")"

if [[ -f "$DB_PATH" ]]; then
  SAFETY="$DB_PATH.pre-restore.$(date -u +%Y%m%dT%H%M%SZ)"
  cp -f "$DB_PATH" "$SAFETY"
  echo "Current DB saved as: $SAFETY"
fi

rm -f "${DB_PATH}-wal" "${DB_PATH}-shm"
cp -f "$BACKUP" "$DB_PATH"
rm -f "${DB_PATH}-wal" "${DB_PATH}-shm" 2>/dev/null || true

echo "Restored: $DB_PATH from $BACKUP"
echo "Restart the Next.js process so it reopens the database connection."
