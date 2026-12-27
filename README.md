# Nematisport Platform

Persian-first bilingual commerce and operations platform for sports/combat apparel manufacturing, custom production and commercial printing.

## Product architecture
- Next.js 15, React 19 and TypeScript.
- Hosted web application with Persian RTL and English LTR interfaces.
- Server-managed SQLite persistence for the current single-instance deployment profile.
- Installable web experience; a native Android application is a separate future deliverable.
- Deployment target: managed Node.js hosting with persistent storage and controlled ingress.

## AI customer operations\n- Persian-first Nematisport receptionist for sportswear, combat apparel, custom production, printing, wholesale and customer support.\n- Admin-controlled knowledge imports with provenance, review and publication.\n- Consent-aware conversations, order enquiries, support tickets and operational reporting.\n- See [AI Receptionist Architecture](docs/AI-RECEPTIONIST-ARCHITECTURE.md) for configuration, provider selection and release gates.\n\n## Core workflows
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

Open the development URL printed by Next.js.

## Operational limits
- Historical Telegram prices and stock are unverified and are not imported as live catalogue data.
- Checkout requires reviewed active product variants and creates a purchase request only.
- The legacy stock-reserving order route remains disabled until reservation, expiry, cancellation and stock-release transitions are implemented and tested.
- External payment callbacks remain disabled until a public callback endpoint, signature verification, replay protection and reconciliation are qualified.
- A native Android APK has not been produced.
- Back up the configured persistent database using the hosting provider's supported snapshot/export procedure.

Read [Agent execution instructions](AGENTS.md), [Commercial execution plan](docs/COMMERCIAL-EXECUTION-PLAN.md), [Audit report](docs/AUDIT-REPORT-2026-12-26.md), [Remediation register](docs/REMEDIATION-REGISTER.md) and [Project roadmap](docs/PROJECT-ROADMAP.md) before making changes.
