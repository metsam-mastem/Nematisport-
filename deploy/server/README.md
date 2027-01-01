# Nematisport Server Installation Bundle

## Supported target

- Linux VPS (Ubuntu/Debian LTS recommended).
- Docker Engine and Docker Compose v2 installed and available to the operator.
- Inbound TCP 80/443 for HTTPS ingress; application port 3000 remains bound to loopback.
- Single application instance while SQLite is the active system of record.

## First installation

1. Extract the complete release source bundle.
2. Review `.env.example` and create `.env` if project-specific runtime variables are added.
3. Run from the extracted repository root:

```bash
bash deploy/server/install.sh
```

The installer validates Docker and Compose, validates the Compose configuration, builds the production image, starts the service and waits for the application health endpoint. If an existing container is detected, it creates a SQLite online backup before rebuilding.

## Update

Extract the new release into a new directory or stage it alongside the current deployment. Preserve the existing `.env` and Docker volume. After reviewing the release notes, run:

```bash
bash deploy/server/update.sh
```

The update script creates a verified SQLite backup before rebuilding and starting the service.

## Backup

```bash
bash deploy/server/backup.sh /srv/nematisport-backups
```

The backup uses SQLite's online backup API inside an ephemeral utility container and writes a SHA-256 sidecar. Copy backups to encrypted off-host storage and periodically test restore using the existing restore procedure in `scripts/restore-local-db.sh`.

## HTTPS and public exposure

The application binds to `127.0.0.1:3000`; do not expose port 3000 publicly. Configure a reverse proxy such as Caddy or Nginx for TLS, request limits, access logging and trusted proxy behavior. Follow `docs/SELF-HOSTED-VPS.md`. A successful local health check does not prove DNS, TLS, firewall or external reachability.

## Data and topology constraints

- Keep one application instance with SQLite. Do not mount the SQLite volume read-write into multiple replicas.
- Do not run `docker compose down -v`; it deletes persistent application data.
- The installer does not provision a cloud database, configure DNS, change firewall/SSH policy, activate payment providers or migrate live data.
- Production PostgreSQL cutover remains a separate gated migration.
- Never put credentials, private keys, production database files or customer data in the release archive.
