# Nematisport — Product Roadmap

The Product Charter and Project Context are canonical. This roadmap tracks delivery toward an online website/web app and native Android app.

## Current verified baseline

- Next.js web application and installable PWA shell exist.
- Native Android app does not yet exist.
- The current persistence layer still includes SQLite/local-runtime assumptions.
- The current Studio endpoint targets a local llama.cpp model and is not an online multi-user AI service.
- Public checkout currently creates purchase requests; it does not reserve stock or establish an accepted order.
- Legacy stock-reserving checkout endpoint remains disabled (HTTP 410).
- Authenticated admin/RBAC, production order lifecycle and payment reconciliation are not yet complete.

## Delivery phases

### P0 — Product scope and contracts
- Product Charter, Target Architecture, Project Context and E2E strategy approved.
- Remove obsolete Termux/local-only onboarding and test artifacts.
- Record all remaining legacy local-runtime dependencies.

### P1 — Online backend foundation
- Hosted PostgreSQL, migrations and repository abstraction.
- HTTPS API versioning, authentication, sessions and RBAC.
- Managed media/document storage, audit and observability.
- Deployment secrets, backups and restore rehearsal.

### P2 — Web commerce and operations
- Verified catalogue and variant management.
- Customer accounts, enquiries, CRM and quotations.
- Order lifecycle, stock reservations, payment integration and fulfilment.
- Manufacturing and print-job workflows.

### P3 — Native Android
- Kotlin/Compose app shell, secure authentication and typed API client.
- Customer journeys, notifications/deep links where justified.
- Staff workflows based on approved permissions.
- Android E2E suite and signed release process.

### P4 — Cross-client quality and launch
- Playwright web E2E and Maestro/Android instrumentation coverage.
- Cross-client contract tests and critical journey parity.
- Security, privacy, accessibility, RTL/LTR and performance acceptance.
- Staging rehearsal, rollback, monitoring and support readiness.

### P5 — Optional AI
- Decide provider, budget, data-processing terms and retention.
- Implement server-side AI gateway with read-only tools first.
- Add human-approved drafting workflows and provenance.
- Defer agentic writes until separately threat-modeled and E2E verified.

## Release blockers

- Local SQLite/local-model implementation still used by runtime.
- Native Android client absent.
- Authentication/RBAC and customer isolation not evidenced end-to-end.
- Order, inventory and payment state machines incomplete.
- Production backup/restore, observability and deployment recovery evidence incomplete.
- Full web and Android E2E suites not yet implemented.
