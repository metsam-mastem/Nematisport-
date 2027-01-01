#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKUP_DIR="${1:-$ROOT/backups}"
mkdir -p "$BACKUP_DIR"
BACKUP_DIR="$(cd "$BACKUP_DIR" && pwd)"
command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker is required." >&2; exit 1; }
docker inspect nematisport-web >/dev/null 2>&1 || { echo "ERROR: nematisport-web container is not present." >&2; exit 1; }

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
NAME="nematisport-${STAMP}.sqlite"
docker run --rm --volumes-from nematisport-web -v "$BACKUP_DIR:/backup" alpine:3.21 sh -ec '
  apk add --no-cache sqlite
  DB=/data/nematisport.sqlite
  test -f "$DB"
  sqlite3 "$DB" ".backup /backup/'"$NAME"'"
  test "$(sqlite3 /backup/'"$NAME"' "PRAGMA integrity_check;")" = "ok"
  cd /backup
  sha256sum "'"$NAME"'" > "'"$NAME"'.sha256"
'
echo "Backup verified: $BACKUP_DIR/$NAME"
