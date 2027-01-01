# ADR-DEPLOY-0001 — Self-Hosted Server as the Primary Deployment Target

- **Status:** Accepted direction; server provisioning and production release remain pending
- **Date:** 2027-01-02
- **Decision owner:** Project owner
- **Supersedes:** The provisional hybrid/managed-hosting exploration in earlier deployment notes
- **Related:** [Dedicated VPS runbook](../SELF-HOSTED-VPS.md), [Issue #115](https://github.com/metsam-mastem/Nematisport-/issues/115), [Issue #166](https://github.com/metsam-mastem/Nematisport-/issues/166)

## Context

Nematisport is intended to run on a server controlled by the project owner. The current managed preview deployment is temporary and is not the production target. The repository has no managed-hosting SDK dependency, no provider-specific deployment manifest, and no application code that requires a proprietary hosting runtime. The app already has a Node.js 22 Dockerfile, Next.js standalone output, Docker Compose, persistent SQLite volume and a dedicated VPS runbook.

The application currently uses SQLite for active business persistence. It must remain a single active application instance while SQLite is authoritative. PostgreSQL runtime/schema groundwork exists, but live business routes have not yet been migrated and no production PostgreSQL provider is provisioned.

## Decision

1. **Primary target:** a dedicated Linux VPS or physical/dedicated server controlled by the owner.
2. **Application packaging:** Docker image built from the repository's Dockerfile; Docker Compose for the initial single-server service lifecycle.
3. **Ingress:** Caddy on the host as reverse proxy and TLS terminator; only ports 80/443 are public. The Next.js container remains bound to loopback.
4. **Runtime:** Node.js 22, Next.js standalone server, one active application instance.
5. **Current persistence:** SQLite on a dedicated persistent host volume. No horizontal scaling or shared read/write SQLite mounts.
6. **Future persistence:** complete the staged PostgreSQL route migration, data reconciliation, backup/restore and rollback rehearsal before running multiple application instances.
7. **Artwork/media:** initial uploads, once implemented, must use a private persistent server data directory outside the web root and container image, with strict ownership checks and off-host encrypted backups. A self-hosted S3-compatible service (for example MinIO) may be evaluated later if shared object storage is required; it is not a prerequisite for the first single-server release.
8. **Deployment portability:** application source and Docker image must not depend on a hosting provider SDK, proprietary build adapter, managed platform filesystem or provider-specific environment contract.
9. **Temporary preview:** any existing managed preview may remain only as a disposable, non-production convenience until the owner disconnects it. It is not a release target, system of record, or required CI gate.
10. **No production cutover** until the server, domain/DNS, firewall, TLS, backups, restore, monitoring, ingress and application acceptance gates pass.

## Target topology

```text
Public Internet
    |
    | DNS -> owner-controlled server
    v
Firewall (80/443; restricted SSH)
    |
    v
Caddy (host service; automatic HTTPS)
    |
    | reverse_proxy 127.0.0.1:3000
    v
Docker Compose
    |
    +--> Next.js standalone container (Node 22)
    |
    +--> Persistent /data volume
             |
             +--> SQLite (single writer, current phase)
             +--> Private artwork directory (future upload phase)
    |
    +--> Off-host encrypted backups (separate destination)
```

## Release sequence

### Phase A — Prepare the portable artifact

- Keep the existing Dockerfile, standalone output and Compose health check.
- Ensure CI builds the production image and tests the health endpoint.
- Keep secrets out of Git and out of image layers.
- Pin deployment to reviewed immutable tags/commits.

### Phase B — Provision and qualify the owner-controlled server

- Record server provider/ownership, region, OS, CPU/RAM/disk, public IP, domain and DNS control.
- Install supported Linux updates, Docker Engine and Compose plugin.
- Configure restricted SSH, firewall, Caddy and HTTPS.
- Create persistent data and backup destinations with least-privilege permissions.
- Verify direct-origin exposure, TLS, health checks, logs, restart behavior and disk alerts.

### Phase C — Rehearse before public cutover

- Restore a test database snapshot into an isolated environment.
- Run the production container against a persistent volume.
- Exercise critical public and admin journeys, authentication, rate limiting, uploads (only after implemented), and rollback.
- Verify off-host encrypted backup and timed restore.
- Record evidence and owner go/no-go.

### Phase D — Switch DNS and retire the temporary preview

- Lower DNS TTL ahead of the planned cutover.
- Deploy and verify the owner-controlled server before changing public DNS.
- Switch DNS only after explicit owner approval.
- Monitor traffic, errors, database writes and backups.
- Keep the old preview disconnected or disabled after the server is accepted; do not delete data or accounts needed for rollback until the owner confirms retention requirements.

## Database and scaling constraints

- SQLite remains single-instance only.
- Do not use multiple application replicas against one SQLite file.
- Do not place SQLite on an unverified network filesystem.
- PostgreSQL cutover requires repository conversion, real PostgreSQL integration, snapshot import, row/key/FK/hash/aggregate reconciliation, staging rehearsal and rollback evidence.
- A successful Docker build or health endpoint does not prove business readiness or production safety.

## Security and operations

- Expose only required public ports; keep port 3000 private.
- Do not trust arbitrary forwarded-IP headers. If a CDN/proxy is introduced, authenticate the origin path, restrict trusted proxy ranges and block bypass.
- Use SSH keys, least-privilege service accounts and secret files outside the repository.
- Apply OS/container security updates and monitor disk, CPU, memory, service health, TLS expiry and backup age.
- Keep customer artwork private; never serve quarantine files as static public assets.
- Backups must be encrypted, stored off-host and restore-tested.
- Define RPO/RTO and retention with the owner before commercial launch.

## Explicit non-goals

- No dependency on a managed hosting SDK or proprietary runtime adapter.
- No managed-hosting-specific runtime adapter.
- No multi-region or horizontal application scaling in the SQLite phase.
- No production database migration, DNS switch, account deletion or production deploy by this ADR alone.
- No claim that a server has already been provisioned.

## Revisit triggers

Revisit only if the owner explicitly changes the deployment target, the server cannot meet required availability/security/capacity, or measured operating cost justifies a managed alternative. Any change requires a new ADR and migration/exit plan.
