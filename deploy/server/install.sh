#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

log() { printf '[nematisport-install] %s\n' "$*"; }
fail() { printf '[nematisport-install] ERROR: %s\n' "$*" >&2; exit 1; }

[[ "$(uname -s)" == "Linux" ]] || fail "This installer targets Linux VPS hosts."
command -v docker >/dev/null 2>&1 || fail "Docker Engine is missing. Install Docker Engine and the Compose plugin first."
docker info >/dev/null 2>&1 || fail "Docker daemon is unavailable or current user lacks permission."
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 plugin is required."
command -v curl >/dev/null 2>&1 || fail "curl is required for readiness verification."

[[ -f Dockerfile && -f docker-compose.yml && -f package-lock.json ]] || fail "Run this installer from the extracted Nematisport source bundle."
[[ -f .env ]] || { cp .env.example .env; chmod 600 .env; log "Created .env from .env.example; review it before public exposure."; }

docker compose config --quiet || fail "Docker Compose configuration is invalid."

if docker inspect nematisport-web >/dev/null 2>&1; then
  log "Existing application detected; creating a consistent database backup before update."
  bash deploy/server/backup.sh
fi

log "Building and starting the application."
docker compose up -d --build

log "Waiting for application health."
for attempt in $(seq 1 60); do
  state="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' nematisport-web 2>/dev/null || true)"
  if [[ "$state" == "healthy" ]]; then
    curl --fail --silent http://127.0.0.1:3000/api/health >/dev/null || fail "Container is healthy but HTTP health endpoint failed."
    log "Installation completed. Local endpoint: http://127.0.0.1:3000"
    log "Configure HTTPS ingress using docs/SELF-HOSTED-VPS.md before public launch."
    docker compose ps
    exit 0
  fi
  if [[ "$state" == "unhealthy" || "$state" == "exited" ]]; then
    docker compose logs --tail=100 web >&2
    fail "Application entered state: $state"
  fi
  sleep 3
done

docker compose logs --tail=100 web >&2
fail "Timed out waiting for application health."
