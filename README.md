# Nematisport

**Nematisport is an online commerce and business-operations platform for sportswear, combat-sports apparel, custom garment production, and commercial printing.**

The product has two first-class client applications backed by one online platform:

1. **Website and Web App** — responsive, Persian-first (RTL) and English (LTR), for public discovery, catalogue, enquiries, customer accounts and approved commerce workflows.
2. **Android App** — a native Android application for customers and authorized staff, using the same authenticated backend APIs and business rules as the web app.

## Product boundaries

- One canonical online backend, one authoritative database, and shared identity, authorization, catalogue, order and audit contracts.
- Web and Android are clients; neither owns business rules or authoritative business data.
- Apparel manufacturing, garment decoration and commercial printing are the business domains.
- Public prices, availability, production capabilities, certifications and lead times require approved source records.
- Payment, stock reservation, order acceptance and production transitions must be server-authorized and auditable.

## Target architecture

- Web: Next.js, React and TypeScript.
- Android: native Kotlin + Jetpack Compose application.
- Backend: versioned HTTPS API and server-side business services.
- Data: managed, production-grade relational database; PostgreSQL is the target reference.
- Media/documents: managed object storage with access controls and provenance.
- Delivery: hosted web deployment and Android release distribution.
- AI: optional, server-mediated assistance; never a dependency for core commerce or operations.

The repository currently contains a Next.js web application and an installable PWA shell. **A PWA is not the native Android application.** Native Android client and online backend/database migration are explicit delivery work, not completed capabilities.

## Business domains

- Storefront, product catalogue and customer experience.
- Customer enquiries, CRM and quotations.
- Orders, payments, fulfilment and returns.
- Inventory and material traceability.
- Apparel BOMs, work orders, production routing and quality control.
- Print jobs, prepress, press, finishing and quality control.
- Shared administration, permissions, documents, reporting and audit.

## Development

Use Node.js 22 and the repository CI workflow:

```bash
npm install
npm run test
npm run typecheck
npm run lint
npm run build
```

CI is the verification gate. Use feature branches and reviewed pull requests; `main` is the canonical source of truth.

## Current migration boundary

Some legacy application code still uses SQLite and a local-model Studio adapter. These are **legacy implementation details**, not the target production architecture. They must be replaced or removed through tested migrations before public multi-user production. Do not deploy the current local persistence/model configuration as the online production architecture.

## Project documents

- [Product charter](docs/PRODUCT-CHARTER.md)
- [Target architecture](docs/TARGET-ARCHITECTURE.md)
- [Project context and engineering contract](docs/PROJECT-CONTEXT.md)
- [End-to-end test strategy](docs/E2E-TEST-STRATEGY.md)
- [AI and agent strategy](docs/AI-AGENT-STRATEGY.md)
- [Legacy runtime migration register](docs/LEGACY-MIGRATION-REGISTER.md)
- [Project roadmap](docs/PROJECT-ROADMAP.md)
- [Security audit](docs/SECURITY-AUDIT-2026-12-25.md)
- [Historical AI Studio / Flow / GitHub research](docs/RESEARCH-GOOGLE-AI-STUDIO-FLOW-GITHUB.md)

## Release principle

A successful build or an installable PWA is not proof of a production-ready online platform. Release requires working end-to-end business flows, authorization, data integrity, recovery, observability, and verified web and Android acceptance.
