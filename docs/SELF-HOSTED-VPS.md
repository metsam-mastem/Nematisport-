# Nematisport — Dedicated VPS Runbook

## Scope and topology

This server is dedicated to Nematisport only. Do not colocate EKTA, unrelated applications, shared databases or unrelated credentials on this host.

```text
Internet
  |
  | TCP 80/443
  v
Caddy (host service; automatic HTTPS)
  |
  | 127.0.0.1:3000
  v
Nematisport web container
  |
  | /data (persistent Docker volume)
  v
SQLite database
```

Keep one web container while SQLite is the system of record. Do not scale Compose replicas or attach this SQLite volume read-write to another application instance.

## Host baseline

Use a supported Ubuntu/Debian LTS release with security updates enabled. Provision a non-root operator account with sudo, SSH keys and a documented recovery path. Install Docker Engine and the Compose plugin from Docker's official repository.

Before changing SSH or firewall rules, keep the current SSH session open and verify a second session can connect. Permit the actual SSH port before enabling the firewall.

Example UFW policy (replace the SSH port if it is not 22):

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
```

Do not publish port 3000 publicly. The Compose profile binds it to loopback only. Docker firewall behavior varies by host configuration; verify externally that only intended ports are reachable.

## Release and startup

1. Check out a reviewed release/tag on the server; do not deploy an unreviewed feature branch.
2. Confirm `.env` and secret files are not tracked by Git. Keep production credentials in a root-readable or service-account-readable file outside the repository.
3. Review the Compose file and image build inputs.
4. Build and start the single service:

```bash
docker compose up -d --build
docker compose ps
curl -fsS http://127.0.0.1:3000/api/health
docker compose logs --tail=100 web
```

The health endpoint must return HTTP 200 with `{"status":"ok"}`. A successful process start alone is not readiness.

## HTTPS ingress with Caddy

Install Caddy as a host service using its official package instructions. Point the domain's A/AAAA records to this server and ensure ports 80 and 443 are reachable. Replace the example hostname:

```caddyfile
shop.example.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

Validate and reload Caddy using the service's documented commands. Confirm certificate issuance, HTTP-to-HTTPS behavior, request-size policy, access logs and security headers. Do not enable trust of arbitrary `X-Forwarded-For` values. If a CDN or upstream proxy is introduced, configure its exact trusted proxy ranges and block direct-origin bypass before using client-IP metadata.

## Database backup

The Compose named volume is `nematisport-data`. On a Linux Docker host, identify its mountpoint:

```bash
docker volume inspect -f '{{ .Mountpoint }}' nematisport-data
```

Use the returned host path as the database directory. The backup script uses SQLite's online backup API and writes a SHA-256 sidecar. Example (replace the path with the actual mountpoint):

```bash
sudo env NEMATISPORT_DB_PATH=/var/lib/docker/volumes/nematisport-data/_data/nematisport.sqlite \
  ./scripts/backup-local-db.sh /srv/nematisport-backups
```

Store backups encrypted on a separate disk or remote backup target, restrict access, and define retention. A backup on the same VPS is not disaster recovery. Do not copy the database, WAL and SHM files independently.

## Restore drill and emergency restore

Perform restore first on an isolated staging copy. For an approved production restore:

1. Announce maintenance and stop the app: `docker compose stop web`.
2. Verify the backup SHA-256 sidecar and SQLite integrity.
3. Set `NEMATISPORT_DB_PATH` to the actual volume database path and run the restore script with explicit downtime confirmation:

```bash
sudo env NEMATISPORT_DB_PATH=/var/lib/docker/volumes/nematisport-data/_data/nematisport.sqlite \
  NEMATISPORT_APP_STOPPED=1 \
  ./scripts/restore-local-db.sh /srv/nematisport-backups/backup.sqlite
```

4. Start the app: `docker compose up -d`.
5. Check `/api/health`, review logs, verify critical records and document restore duration, recovered timestamp, checksum and operator.

Do not run restore while the app is writing to the database. The restore script refuses to proceed unless `NEMATISPORT_APP_STOPPED=1` is set and creates a pre-restore safety copy.

## Updates and rollback

- Back up before every release that changes the schema.
- Deploy immutable reviewed tags/commits; record the deployed SHA.
- Keep the previous known-good image available for rollback.
- Do not use `docker compose down -v`; it deletes the persistent database volume.
- Roll back application code and database only according to a tested compatibility/restore plan; do not assume schema downgrades are safe.

## Monitoring and launch gates

- Monitor host disk, memory, CPU, Docker health, TLS expiry, backup age and backup destination capacity.
- Alert on failed health checks, missing backups and low disk space.
- Keep logs access-controlled and redact credentials and customer data.
- Verify off-host encrypted backup and complete a timed restore drill.
- Replace the current shared SQLite rate-limit bucket with a trusted edge-managed or distributed per-client limiter before public launch.
- Confirm session/RBAC/CSRF/origin controls, security headers, direct-origin blocking and ingress behavior.
- Keep payment activation disabled until signed callbacks, replay defense, idempotency, reconciliation and sandbox evidence are accepted.

This runbook is an operational procedure, not evidence that a server has already been provisioned or tested.
