# Nematisport Platform

Persian-first bilingual commerce and operations platform for sports/combat apparel manufacturing, custom production and commercial printing.

## Product architecture
- Next.js 15, React 19 and TypeScript.
- Hosted web application with Persian RTL and English LTR interfaces.
- Server-managed SQLite persistence for the current single-instance deployment profile.
- Installable web experience plus native Android (Kotlin/Jetpack Compose) and Windows (.NET 8 WPF) client foundations.
- Deployment target: managed Node.js hosting with persistent storage and controlled ingress.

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

Open the development URL printed by Next.js.

## Operational limits
- Historical Telegram prices and stock are unverified and are not imported as live catalogue data.
- Checkout requires reviewed active product variants and creates a purchase request only.
- The legacy stock-reserving order route remains disabled until reservation, expiry, cancellation and stock-release transitions are implemented and tested.
- External payment callbacks remain disabled until a public callback endpoint, signature verification, replay protection and reconciliation are qualified.
- Native clients currently provide server-readiness checks only. Native sign-in and authenticated business workflows remain gated on backend public-client OIDC and bearer-token support. CI builds unsigned Android and Windows packages; signing and physical-device installation are separate release gates.
- Back up the configured persistent database using the hosting provider's supported snapshot/export procedure.

Read [Agent execution instructions](AGENTS.md), [Commercial execution plan](docs/COMMERCIAL-EXECUTION-PLAN.md), [Audit report](docs/AUDIT-REPORT-2026-12-26.md), [Remediation register](docs/REMEDIATION-REGISTER.md) and [Project roadmap](docs/PROJECT-ROADMAP.md) before making changes.
