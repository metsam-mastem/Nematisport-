# Legacy Managed-Hosting Notes

**Status:** Superseded for the Nematisport production target.

The project owner has selected an owner-controlled Linux server/VPS as the primary deployment target. Do not use this document to provision a new managed-hosting service.

Canonical deployment documentation:
- [Deployment architecture](HYBRID-DEPLOYMENT-ARCHITECTURE.md)
- [Self-hosted VPS runbook](SELF-HOSTED-VPS.md)
- [ADR-DEPLOY-0001](adr/ADR-DEPLOY-0001-self-hosted-primary.md)

The repository's Dockerfile and Docker Compose profile are the portable deployment contract. Any temporary preview environment is optional and disposable; it must not be required for builds, CI, application runtime, data persistence or production operation.

SQLite remains single-instance only. Public launch still requires verified server provisioning, DNS/TLS, ingress security, off-host backup/restore, monitoring and owner approval.
