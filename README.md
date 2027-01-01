# Nematisport Platform

Persian-first bilingual commerce and operations platform for sports/combat apparel manufacturing, custom production and commercial printing.

## Product architecture
- Next.js 15, React 19 and TypeScript.
- Persian RTL and English LTR interfaces.
- Current single-instance SQLite persistence with PostgreSQL migration foundation.
- Installable web experience; native Android is a separate future deliverable.
- **Primary deployment:** owner-controlled Linux VPS/dedicated server using Docker Compose and Caddy.
- No managed-hosting provider is required by the application.

## AI customer operations
- Persian-first Nematisport receptionist for sportswear, combat apparel, custom production, printing, wholesale and customer support.
- Admin-controlled knowledge imports with provenance, review and publication.
- Consent-aware conversations, order enquiries, support tickets and operational reporting.
- See [AI Receptionist Architecture](docs/AI-RECEPTIONIST-ARCHITECTURE.md).

## Core workflows
- Product and variant catalogue with provenance.
- Customer enquiries and quotation requests.
- Purchase-request checkout; public checkout does not reserve or decrement stock.
- Persistent rate-limit counters and audit events.
- Operational administration subject to server-side authorization.

## Local development
```bash
npm ci
npm run dev
```

## Self-hosted deployment
The repository includes a production Dockerfile, Docker Compose profile and a dedicated Linux VPS runbook.

- [Deployment architecture](docs/HYBRID-DEPLOYMENT-ARCHITECTURE.md)
- [Self-hosted VPS runbook](docs/SELF-HOSTED-VPS.md)
- [Deployment decision record](docs/adr/ADR-DEPLOY-0001-self-hosted-primary.md)

The current SQLite deployment must run as one application instance with a persistent data volume. Do not scale horizontally until PostgreSQL route migration and data reconciliation are complete.

## Operational limits
- Historical Telegram prices and stock are unverified and are not imported as live catalogue data.
- Checkout requires reviewed active product variants and creates a purchase request only.
- The legacy stock-reserving order route remains disabled until reservation, expiry, cancellation and stock-release transitions are implemented and tested.
- External payment callbacks remain disabled until a public callback endpoint, signature verification, replay protection and reconciliation are qualified.
- A native Android APK has not been produced.
- Production release requires off-host encrypted backup, restore evidence, secure ingress, monitoring and owner approval.

Read [Agent execution instructions](AGENTS.md), [Commercial execution plan](docs/COMMERCIAL-EXECUTION-PLAN.md), [Remediation register](docs/REMEDIATION-REGISTER.md) and [Project roadmap](docs/PROJECT-ROADMAP.md) before making changes.
