#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker is required." >&2; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "ERROR: Docker Compose v2 is required." >&2; exit 1; }
command -v curl >/dev/null 2>&1 || { echo "ERROR: curl is required for health verification." >&2; exit 1; }
docker inspect nematisport-web >/dev/null 2>&1 || { echo "ERROR: No existing Nematisport container; use install.sh for first installation." >&2; exit 1; }

bash deploy/server/backup.sh
docker compose up -d --build

for attempt in $(seq 1 60); do
  state="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' nematisport-web 2>/dev/null || true)"
  if [[ "$state" == "healthy" ]] && curl --fail --silent http://127.0.0.1:3000/api/health >/dev/null; then
    echo "Update completed and health check passed."
    docker compose ps
    exit 0
  fi
  if [[ "$state" == "unhealthy" || "$state" == "exited" ]]; then
    docker compose logs --tail=100 web >&2
    echo "ERROR: Updated application is $state. Database backup is preserved." >&2
    exit 1
  fi
  sleep 3
done

docker compose logs --tail=100 web >&2
echo "ERROR: Update health check timed out. Database backup is preserved." >&2
exit 1
