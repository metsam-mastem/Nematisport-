# Technical Research and Dependency Review — 2027-01-01

**Repository:** `metsam-mastem/Nematisport-`  
**Reviewed branch:** `feat/responsive-commerce-experience`  
**Reviewed commit:** `b76f4af0727df4202edb167c0413c12fdc5cf4cb`  
**Pull request:** #153 (open; not merged)  
**Evidence boundary:** Source files and workflow results inspected on the reviewed commit. This document does not assert production readiness.

## 1. Verified CI state

| Check | Run ID | Result |
|---|---:|---|
| CI | 53181940105 | PASS — completed / success |
| Security analysis | 53181940094 | PASS — completed / success |

The pull request remains open. GitHub reports the branch as mergeable. No merge or deployment was performed.

## 2. Application stack observed

- Next.js `^15.5.7`, React / React DOM `^19.1.1`, TypeScript `^5.8.3`.
- Node.js 22 in the CI workflow.
- SQLite runtime persistence with a separate PostgreSQL driver and migration foundation.
- `node:test` for repository unit/integration tests; ESLint and TypeScript checks; production build; protected API route integration; Docker build and container health smoke test.
- No Playwright or axe browser-test dependency was found in the inspected package manifest.

## 3. Inquiry workflow findings

The SQLite implementation defines the following inquiry transitions:

- `pending → in_review | rejected`
- `in_review → quoted | rejected`
- `quoted → accepted | rejected`
- `accepted → completed`
- `rejected` and `completed` are terminal.

The manager mutation route checks same-origin requests, session presence, manager role bindings, permission and scope, UUID parameters, request shape and allowed status values. The persistence function uses an immediate transaction, verifies inquiry scope, checks the transition, updates the current manager note and writes an `audit_events` status event.

### Confirmed gaps

1. `quoted` is a workflow status, not a quotation aggregate.
2. The inspected schema has no dedicated quotation entity, quotation versions, quotation line items, validity period, customer acceptance record or immutable price snapshot.
3. `manager_note` is a single current-state field. Updating it replaces the previous value.
4. The inquiry status audit event records actor, status and scope, but does not preserve the manager note as a historical event.
5. The inspected customer inquiry contract documents persistence and validation, but not a customer-visible quotation lifecycle.

These gaps mean the current status transition must not be presented as a complete quote-to-order workflow.

## 4. Recommended implementation sequence

1. Define a quotation domain contract before changing schema: currency, integer minor-unit representation, line-item snapshot, quantity, unit price, discounts, tax policy, total, validity interval, revision number, issuer, customer decision and timestamps.
2. Define immutable quotation revisions. A revision must not mutate after publication; amendments create a new revision linked to the same inquiry and quotation aggregate.
3. Define explicit lifecycle transitions and authorization for draft, issued, viewed, accepted, rejected, expired and superseded states. Confirm business policy before finalizing these states.
4. Link accepted quotation revisions to order creation through a transactional, idempotent operation. Never trust client-supplied totals.
5. Add event-history persistence for inquiry and quotation changes. Keep customer PII out of generic operational logs; define which notes are private/internal versus customer-visible.
6. Add migration and SQLite/PostgreSQL schema parity tests before connecting production routes to PostgreSQL.
7. Add browser-level tests for customer and manager journeys, then automated accessibility scans and manual RTL/LTR checks.

## 5. Library assessment

| Library / standard | Purpose | Decision |
|---|---|---|
| Playwright Test | Browser E2E, Chromium/Firefox/WebKit, mobile viewport projects | Recommended for the next browser-test workstream; not installed in this change |
| `@axe-core/playwright` | Automated accessibility checks within Playwright | Recommended as a test-only dependency; automated scans do not replace manual review |
| Next.js App Router built-ins | Server Components, metadata, route handling and framework optimizations | Prefer built-ins before adding overlapping abstractions |
| OWASP ASVS 5.0.0 | Security verification requirements | Adopt as a traceable audit reference, not as a runtime dependency |
| WCAG 2.2 | Accessibility acceptance criteria | Adopt as the accessibility target |

No dependency was added or upgraded as part of this review. A library should be added only with a defined test/use case, supported Node/Next compatibility, active maintenance, license review, lockfile update and CI evidence.

## 6. Runtime and upgrade policy

The workflow currently pins Node.js 22. Node.js release guidance lists 22 as Maintenance LTS through 2027-04-30 and 24 as LTS through 2028-04-30; 26 is listed as Active LTS. Do not change the CI runtime solely because a newer line exists. First verify compatibility across the deployment target, native modules, Docker base image, Next.js, PostgreSQL driver and test tooling. Prefer a staged runtime upgrade with CI matrix evidence.

Next.js 16 is available and documents a Node.js minimum of 20.9. This does not establish that the current application is ready for a major upgrade. Keep Next.js 15.5 in place until the official upgrade guide, breaking changes, plugins, build output and deployment behavior are reviewed and tested.

## 7. Official references

- Next.js production checklist: https://nextjs.org/docs/app/guides/production-checklist
- Next.js data security: https://nextjs.org/docs/app/guides/data-security
- Next.js Server and Client Components: https://nextjs.org/docs/app/getting-started/server-and-client-components
- Next.js 16 release: https://nextjs.org/blog/next-16
- Node.js release schedule: https://github.com/nodejs/Release
- Playwright accessibility testing: https://playwright.dev/docs/accessibility-testing
- Playwright release notes: https://playwright.dev/docs/release-notes
- axe Playwright package: https://www.npmjs.com/package/@axe-core/playwright
- WCAG 2.2: https://www.w3.org/TR/wcag/
- OWASP ASVS 5.0.0: https://asvs.owasp.org/

## 8. Execution boundary

This review is documentation and architecture analysis only. It does not create quotation tables, change inquiry behavior, install dependencies, migrate live data, merge PR #153 or deploy the application. Those changes require a domain contract, focused tests and separate verified implementation.
