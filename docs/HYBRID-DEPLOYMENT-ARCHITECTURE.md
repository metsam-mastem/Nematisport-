# Hybrid Deployment Architecture — Nematisport

## Decision record

- **Selected strategy:** Hybrid, provider-portable.
- **Decision status:** Provisional; current architecture direction approved on 2026-12-26.
- **Active production topology:** Not yet verified or selected.
- **Change policy:** The owner may change this strategy later without redesigning application security or data contracts.

“Hybrid” means the system can use different providers for distinct responsibilities. It does **not** mean that the current SQLite-backed application is safe to run as multiple active production copies.

## Target responsibility split

| Layer | Intended responsibility | Current constraint |
|---|---|---|
| Edge / DNS / TLS / WAF | Public entry, TLS termination, request filtering and edge rate limits | Provider and trusted-proxy contract must be verified before trusting client IP metadata |
| Preview / frontend review | Vercel may host pull-request previews and UI review | Preview data only; not the production system of record |
| Application runtime | One active production Next.js runtime on a supported persistent host (Railway or self-hosted VPS are documented candidates) | Keep one active instance while SQLite is authoritative |
| Database | Durable application records | Current SQLite file must live on persistent storage and have one active writer |
| Media / object storage | Future durable shared media storage | Existing verified local assets remain in the repository; no external storage provider is selected |
| Observability / backups | Independent monitoring, encrypted backups and restore drills | Must be qualified for the actual selected host |

## Safe operating modes

### Mode A — Current transitional mode

- One active production application runtime.
- SQLite on a durable volume attached to that runtime.
- Vercel restricted to previews and non-production UI validation.
- Edge ingress may be hosted separately, but its provider must be selected and documented before application code trusts any forwarded client-IP value.
- Backups are external to the application container and restore-tested.

### Mode B — Future horizontally scalable hybrid mode

Only after a reviewed migration:
- Move application persistence from SQLite to a shared managed database such as PostgreSQL.
- Move user uploads and mutable media to shared object storage.
- Replace instance-local counters with a shared distributed rate limiter or verified edge-managed limits.
- Define session, background-job, cache, migration and rollback behavior across providers.
- Verify direct-origin blocking and trusted ingress with staging evidence.
- Run concurrency and multi-instance tests before increasing production replicas.

## Non-negotiable security boundaries

- Never trust arbitrary `X-Forwarded-For`, `Forwarded` or `X-Real-IP` headers.
- Never add a trust-all-proxies or caller-controlled proxy setting.
- Do not infer the real client IP from undocumented platform behavior.
- Do not expose the application origin directly if the edge layer is expected to enforce security policy.
- Do not run multiple writers against one SQLite database file.
- Do not treat successful CI, a preview URL or a healthy container as proof of production readiness.

## Provider change procedure

A future provider change must be handled through a deployment profile, not application-code assumptions:
1. Record the provider, ingress chain, origin network path and direct-origin restrictions.
2. Confirm documented client-IP and health-check behavior.
3. Validate TLS, forwarded-header overwrite behavior, request-size limits and edge rate limiting.
4. Test forged forwarding headers, missing headers, proxy re-origin, direct-origin access and multiple instances.
5. Verify durable database/media storage, backup and restore.
6. Attach staging evidence and update the selected runbook.
7. Only then change the production ingress or scale-out configuration.

## Open decisions

- Actual production ingress provider and origin network path.
- Whether Vercel is currently used only for previews or also for any live traffic.
- Whether Railway or a self-hosted VPS is the active application runtime.
- Shared database and object-storage providers for the future scale-out mode.
- Edge rate-limit product, thresholds, observability and false-positive override policy.

These are deliberately left unresolved rather than guessed. Issue [#83](https://github.com/metsam-mastem/Nematisport-/issues/83) remains a release blocker until ingress and distributed rate-limit acceptance evidence exists.

## Related runbooks

- [Deployment profiles](RAILWAY_DEPLOYMENT.md)
- [Security operations](SECURITY-OPERATIONS.md)
- [Backup and restore](OPS-BACKUP-RESTORE.md)
- [Remediation register](REMEDIATION-REGISTER.md)
