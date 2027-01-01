# Commercial Workflow and Runtime Architecture Findings

**Review date:** 2027-01-01  
**Target branch:** feat/responsive-commerce-experience  
**Baseline reviewed:** 5cc3371a5be59336a7e854852a6c19507ccae29d

## 1. Verified implementation facts

- The inquiry status transition graph is implemented in `lib/local-db.mjs`: pending -> in_review -> quoted -> accepted -> completed, with rejection allowed from pending, in_review and quoted.
- `updateManagerInquiryStatus` executes inside a SQLite `BEGIN IMMEDIATE` transaction, verifies the manager's scope, updates the current status and manager note, and appends an `inquiry.status.updated` event.
- The current event payload records actor, new status and scope. It does not record the previous status or manager note. The current `manager_note` column is a latest-value field, not a note history.
- The existing tests cover allowed/blocked transitions and scope isolation, but do not assert immutable inquiry transition history or manager-note revision history.
- `order_inquiries` has no independent quotation aggregate in the inspected schema. A status value of `quoted` is therefore not evidence of a complete quotation document or customer acceptance record.
- PostgreSQL migration and SQLite/PostgreSQL schema parity tooling exist. Their presence does not establish that production request handlers use PostgreSQL.

## 2. Commercial workflow gap

A quotation should be an independently addressable, versioned commercial offer linked to an inquiry and customer. The minimum model to validate before implementation:

- quotation header: identifier, inquiry/customer references, currency, issue timestamp, validity deadline, status, subtotal, tax, discount, shipping/other charges, total, payment terms and delivery terms;
- quotation revision: immutable revision number, created-by, created-at, supersedes reference, snapshot of all commercial terms;
- quotation lines: product/service snapshot, description, quantity, unit, unit price, tax treatment, discount and line total;
- decisions: customer acceptance/rejection, actor/channel, timestamp and accepted revision;
- conversion: accepted quotation revision to an order with idempotent conversion and reconciliation.

Do not edit an accepted revision in place. A material commercial change must create a new revision and invalidate or supersede the previous offer according to explicit policy. Store money as integer minor units with an explicit currency and rounding policy; do not assume every market uses Toman or the same tax model.

ERPNext's Quotation model is a useful open-source domain reference: it includes customer/lead, item lines, prices, taxes, validity, delivery expectations and commercial terms, and supports conversion after acceptance. It is a reference for domain completeness, not a mandate to adopt ERPNext.

## 3. Audit-history gap and privacy boundary

The current status audit event does not retain the old status or note content. Before extending the event payload, inspect every audit read endpoint and export path: the repository has a general audit listing function. Do not copy customer contact data or sensitive free-text into broadly readable audit streams.

Preferred design: a dedicated append-only inquiry transition record containing inquiry ID, from-status, to-status, actor ID, timestamp, reason code and a separately permissioned internal note reference. Customer-visible messages must be a distinct record class with explicit publication state. Define retention and redaction rules before shipping.

## 4. Runtime and persistence deployment profiles

SQLite WAL is appropriate for a single-host deployment where all database processes share the same host. SQLite's official WAL documentation explicitly says WAL does not work over a network filesystem and requires processes to share host-local memory.

Recommended deployment gates:
- Single instance: one application writer domain, persistent local block storage, tested backup/restore, and no shared network-mounted SQLite database.
- Multiple application instances: PostgreSQL runtime adoption, connection-pool limits, explicit transactional concurrency control, idempotency constraints, migration verification, and failover/restore tests.
- Do not use a successful PostgreSQL migration preflight or schema parity check as proof that production routes are already PostgreSQL-backed.

## 5. Library and tooling decisions

No new dependency is required to implement the domain model. Keep the existing Node test runner for database state-machine tests.

Candidate addition for a separate browser-test stage:
- Playwright: browser-level workflows for storefront, customer inquiry, manager review, quotation acceptance and responsive navigation.
- `@axe-core/playwright`: automated accessibility checks on representative Persian RTL and English LTR pages.

These tools detect only a subset of accessibility defects. Pair automated scans with keyboard, screen-reader, zoom/reflow and real-device checks. Add browser dependencies only after the CI browser installation and execution cost is measured.

Do not perform a framework major upgrade as part of this commercial workflow change. Keep framework upgrades isolated from domain and schema changes.

## 6. Security and supply-chain improvements

- Follow the Next.js Data Access Layer guidance: authorization at the data boundary, server-only access, and explicit DTOs.
- Keep audit events append-only at the application and database permission layers where practical.
- Preserve the existing `npm audit` CI gate. For any future package publishing, evaluate npm trusted publishing with OIDC rather than long-lived write tokens; this is not needed while the application remains a private, non-published package.
- Keep the existing lockfile and `npm ci` workflow. Evaluate dependency provenance and maintenance before adding libraries.

## 7. Recommended implementation sequence

1. Inspect audit listing route authorization and customer-facing inquiry APIs.
2. Specify quotation revision and acceptance state machines, including currency/tax policy.
3. Add failing tests for revision immutability, stale acceptance, duplicate conversion, scope isolation and audit history.
4. Implement schema changes with SQLite/PostgreSQL parity and migration rollback tests.
5. Add customer and manager APIs with DTO-level data separation.
6. Add Playwright end-to-end workflows and axe scans in a separate CI job.
7. Re-run all CI, database parity, backup/restore, route integration and container smoke tests.

## 8. References

- Next.js data security and DAL: https://nextjs.org/docs/15/app/guides/data-security
- Next.js authentication and authorization: https://nextjs.org/docs/15/pages/guides/authentication
- Next.js production checklist: https://nextjs.org/docs/app/guides/production-checklist
- SQLite WAL constraints: https://www.sqlite.org/wal.html
- Playwright accessibility testing: https://playwright.dev/docs/next/accessibility-testing
- Playwright with Next.js: https://nextjs.org/docs/app/guides/testing/playwright
- ERPNext Quotation domain reference: https://docs.frappe.io/erpnext/quotation.html
- npm trusted publishing: https://docs.npmjs.com/trusted-publishers/
- npm provenance: https://docs.npmjs.com/generating-provenance-statements/

---
This document records research and implementation constraints. It does not claim that the quotation workflow, PostgreSQL runtime, or browser accessibility suite has been implemented.
