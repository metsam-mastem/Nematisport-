# Deployment Profiles — Hybrid, Railway, Vercel and Self-Hosted

> Current strategy: provisional hybrid/provider-portable. See [Hybrid Deployment Architecture](HYBRID-DEPLOYMENT-ARCHITECTURE.md). This does not imply multiple active production instances; SQLite remains single-instance only.

## Deployment contract

Nematisport is an independently operated, single-project deployment. The dedicated server, application runtime, database volume, network policy, backups, monitoring and secrets described here are scoped to Nematisport only; this profile is not a shared host for EKTA or unrelated projects. Keep project services, credentials and persistent data isolated from other workloads.

The application is a Next.js Node.js server with SQLite persistence. The portable production artifact is the repository Dockerfile, built from the committed npm lockfile and Node.js 22. Keep the application single-instance while SQLite is the system of record.

The database path is configured only through `NEMATISPORT_DB_PATH`. Production deployments must mount durable storage at the parent directory of that path. Never store the SQLite database inside the application image, release directory or ephemeral container filesystem.

## Railway profile

Railway is a managed application-hosting environment and can run the repository Dockerfile. Railway automatically detects a root-level file named `Dockerfile`.

1. Connect the GitHub repository and select a non-production test environment first.
2. In the service build settings, select the Dockerfile builder (or confirm automatic Dockerfile detection).
3. Attach a persistent volume to the web service at `/data`.

**Configuration-file compatibility:** this repository already contains a legacy `railway.json`. Railway has deprecated Config as Code in favor of `.railway/railway.ts`; existing JSON/TOML-configured services are supported only until 2027-01-01, and new services cannot opt into the legacy mechanism. Do not rely on `railway.json` for a new service. Configure the service in the Railway dashboard or adopt the current Infrastructure as Code workflow after reviewing its plan.
4. Set `NEMATISPORT_DB_PATH=/data/nematisport.sqlite`.
5. Keep one application replica while SQLite is used.
6. Configure the public domain and HTTPS at Railway ingress.
7. Use the configured `/api/health` readiness check; it verifies that the application can open and query the configured database.
8. Verify backup/export and restore from the persistent volume before production use.

Railway volumes are mounted when the service starts. Do not expect volume data to exist during image build or pre-deploy build steps. Confirm the selected plan's volume capacity and backup options before storing production data.

## Vercel profile

Vercel can deploy the Next.js application and is useful for pull-request previews, UI review and stateless frontend checks. Do not use the current SQLite-backed application as a production commerce deployment on Vercel: function instances do not provide the durable, shared SQLite filesystem required by this application. A deployment may appear healthy while data is ephemeral or isolated between instances.

Before using Vercel for production, migrate persistence to a managed database with durable shared connections (for example PostgreSQL), move uploads to object storage, and verify rate limiting, sessions, background work and migrations against the target runtime. Do not assume a Vercel deployment makes local SQLite persistent.

No `vercel.json` is required for the standard Next.js framework detection. Use Vercel Preview deployments only for approved test data and non-production workflows.

## Self-hosted server profile

The same Dockerfile and image can run on a future VPS or dedicated server:

1. Install a supported Linux distribution, Docker Engine and the Compose plugin.
2. Clone a reviewed release or pull its immutable image.
3. Configure secrets outside Git.
4. Set `NEMATISPORT_DB_PATH=/data/nematisport.sqlite`.
5. Start with `docker compose up -d --build`.
6. Put a reverse proxy (Caddy or Nginx) in front of the container for TLS, request-size limits, access logging and edge rate limiting.
7. Keep the SQLite volume on persistent local storage, not inside the container layer.
8. Schedule SQLite online backups to a separate encrypted destination and run restore drills.
9. Restrict SSH, firewall inbound ports, and expose only HTTPS through the reverse proxy.

The included `docker-compose.yml` is a single-server starter profile. It does not configure a public TLS proxy, firewall, backups, monitoring or disaster recovery by itself.

## Local container test

```bash
docker compose up -d --build
curl -fsS http://localhost:3000/api/health
docker compose logs -f web
```

The named Docker volume `nematisport-data` persists the SQLite database across container replacement. To inspect its name use `docker volume ls`; do not delete it during routine application updates.

## Migration and scaling gates

- SQLite + one application instance only until a database migration is completed.
- Never mount one SQLite database file read-write into multiple application replicas.
- Before horizontal scaling, migrate to PostgreSQL or another supported shared database and use a distributed rate limiter.
- Confirm trusted ingress and direct-origin blocking before deriving client identity from proxy metadata.
- Payments remain disabled until the public callback, signature verification, replay defense, idempotency, reconciliation and sandbox evidence are complete.
- Production is not approved by a successful container build alone; require security, backup/restore, browser, ingress and owner acceptance evidence.

## Operational references

- [Dedicated VPS runbook](SELF-HOSTED-VPS.md)
- [Backup and restore operations](OPS-BACKUP-RESTORE.md)
- [Security operations](SECURITY-OPERATIONS.md)
- [Remediation register](REMEDIATION-REGISTER.md)
