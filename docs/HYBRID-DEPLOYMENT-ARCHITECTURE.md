# Deployment Architecture — Self-Hosted Primary

**Decision:** Nematisport is designed to run on an owner-controlled Linux server. Managed preview hosting is temporary and optional; it is not part of the production architecture.

See [ADR-DEPLOY-0001](adr/ADR-DEPLOY-0001-self-hosted-primary.md) for the decision record and [Dedicated VPS Runbook](SELF-HOSTED-VPS.md) for operational steps.

## Target topology

```text
Internet
  |
  v
Owner-controlled DNS
  |
  v
Server firewall (80/443; restricted SSH)
  |
  v
Caddy — TLS + reverse proxy
  |
  | 127.0.0.1:3000
  v
Docker Compose
  |
  +-- Next.js 15 / Node.js 22 standalone app
  |
  +-- Persistent host volume
  |     +-- SQLite (current single-writer phase)
  |     +-- Private artwork storage (future, not yet implemented)
  |
  +-- Encrypted off-host backup destination
```

## Current application constraints

- The repository already contains a multi-stage Node.js 22 Dockerfile.
- `next.config.ts` uses `output: "standalone"`.
- `docker-compose.yml` binds the app to `127.0.0.1:3000` and mounts a named persistent volume at `/data`.
- SQLite is the active business persistence layer. Run exactly one application instance.
- PostgreSQL runtime and migration groundwork exists, but business route migration and production database provisioning are incomplete.
- No artwork upload/download endpoint or private object-storage adapter is active.

## Deployment principles

1. Build once in CI and deploy the same reviewed container artifact to staging and production.
2. Use immutable release tags/commit SHAs; never deploy arbitrary working branches.
3. Keep secrets outside Git and image layers.
4. Keep application port 3000 private; Caddy is the only public web ingress.
5. Keep durable data outside the application image and container writable layer.
6. Back up encrypted data off-host and test restoration.
7. Do not horizontally scale while SQLite is authoritative.
8. Treat managed preview deployments as disposable review environments only; the app must remain buildable and runnable without them.

## Server responsibilities

| Layer | Selected approach | Status |
|---|---|---|
| Server | Owner-controlled Linux VPS/dedicated host | Target; not provisioned/verified |
| Runtime | Docker Compose + Node.js 22 standalone | Implemented in repository; host deployment not run |
| Reverse proxy | Caddy with automatic HTTPS | Documented; not provisioned |
| Database | SQLite on persistent volume | Implemented; single instance only |
| Future database | PostgreSQL after route/data migration | Foundation exists; production cutover not run |
| Artwork | Private persistent host directory, off-host backups | Design target; upload flow not implemented |
| Monitoring | Host/container health, disk, TLS, backup age | Runbook requirement; not verified |
| Backup | Encrypted off-host backup + restore drill | Scripts/runbook exist; production destination not configured |

## Release gates

Before public DNS cutover:
- Owner confirms server access, IP, region, DNS control and domain.
- Firewall, SSH hardening, Caddy TLS and direct-origin restrictions are verified.
- Docker image starts with persistent volume and health endpoint passes.
- Critical business/admin journeys pass on staging.
- Authentication, authorization, CSRF/origin and rate-limit behavior are verified behind the real ingress.
- Backup is stored off-host and a restore drill passes.
- Logs/alerts, disk capacity, rollback artifact and maintenance procedure are ready.
- Owner explicitly approves DNS cutover.

## Scaling gate

SQLite is not a multi-instance shared database. Before adding replicas, finish PostgreSQL repository conversion, snapshot import and reconciliation, staging cutover, backup/restore and rollback rehearsal; replace local rate-limit state with a shared mechanism and verify session/job behavior.

## Related documents

- [Self-hosted VPS runbook](SELF-HOSTED-VPS.md)
- [Deployment decision](adr/ADR-DEPLOY-0001-self-hosted-primary.md)
- [Backup and restore](OPS-BACKUP-RESTORE.md)
- [Security operations](SECURITY-OPERATIONS.md)
- [Project status](PROJECT-STATUS.md)
