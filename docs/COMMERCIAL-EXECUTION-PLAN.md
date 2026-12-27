# Commercial Execution Plan — Nematisport

**Document ID:** NMS-PLAN-001  
**Version:** 1.2.0  
**Status:** Active execution baseline; changes require PR review.

## 1. Commercial outcome
Deliver a reliable, secure and operationally complete bilingual platform for sportswear, combat apparel, custom production and commercial printing. Convert verified enquiries into approved quotations, traceable orders, controlled production and confirmed fulfilment.

The initial commercial release may operate as an enquiry-and-quotation platform with payments disabled. It must not simulate capabilities that are not implemented or verified.

## 2. Scope
Included: storefront, bilingual UX, catalogue, customer enquiries, quotation workflow, order lifecycle, inventory, administration, production/print operations, payment integration when qualified, delivery, analytics, operational monitoring, audit, backup/restore, CI/CD and a separately delivered native Android application.

## 3. Execution workstreams and gates

### WS-00 — Repository stabilization
- Reconcile open PRs and feature branches against latest main.
- Use the reviewed package-lock.json and npm ci.
- Restrict release workflow triggers to approved refs.
- Establish CI quality gates for tests, typecheck, lint, dependency audit, build and artifact provenance.
Acceptance: reproducible install from clean checkout; all checks evidenced; release workflow cannot publish from an unapproved feature branch.

### WS-01 — Hosted platform architecture
- Select the hosting provider and deployment topology.
- Configure managed ingress, TLS, persistent storage and environment secrets.
- Verify health checks, logs, backups and rollback.
- Keep the current SQLite deployment single-instance unless a migration to a concurrency-safe database is completed.
Acceptance: hosted preview, persistent-data test, ingress policy and rollback evidence.

### WS-02 — Catalogue integrity
- Define canonical Product, Variant, SKU, MediaAsset and PricePolicy schemas.
- Reconcile source posts to candidate products with explicit provenance.
- Add review states: imported, needs_review, verified, approved, published, rejected.
- Validate variant identity, image rights, stock source, price validity and update timestamp.
Acceptance: only approved records can appear as purchasable; every published field has provenance and owner approval.

### WS-03 — Identity and administration
- Select authentication compatible with deployment profile.
- Implement secure sessions, CSRF/origin protection and server-side authorization.
- Define least-privilege roles for owner, administrator, catalogue, sales, production, finance and read-only audit.
- Audit every privileged mutation.
Acceptance: permission matrix tests pass; unauthorized requests fail closed; session expiry and revocation work.

### WS-04 — Enquiry and quotation
- Normalize customer, contact-consent and enquiry records.
- Implement status transitions, assignment, internal notes and follow-up dates.
- Build quotation line items with versioning, validity, tax/shipping policy and approval.
- Preserve immutable quote snapshots.
Acceptance: enquiry → review → quote draft → approval/rejection → customer response is traceable and retry-safe.

### WS-05 — Order and inventory state machine
- Define explicit order and reservation states.
- Implement atomic stock reservation, expiry, cancellation and release.
- Prevent overselling under concurrent requests.
- Store immutable order-item and price snapshots.
- Implement idempotency and audit events for every transition.
Acceptance: concurrency, retries, expiry, cancellation and rollback tests pass; no negative stock or orphaned reservation.

### WS-06 — Payment and fulfilment
- Decide gateway based on supported jurisdiction, fees, settlement and operations.
- Implement server-side initiation and signed callback verification.
- Protect against replay, duplicate settlement and amount mismatch.
- Reconcile gateway records with internal payment ledger.
- Implement shipping, delivery evidence, refund and dispute states.
Acceptance: provider sandbox end-to-end, signature-failure, replay and reconciliation tests pass. Otherwise remain enquiry-only/payment-disabled.

### WS-07 — Manufacturing and print operations
- Model product specification, BOM, material consumption and work order.
- Define production routing, in-house vs outsourced process, supplier assignment and capacity.
- Add QC checkpoints, defect/rework records and packaging.
- Model print job setup, substrate, dimensions, color/process, finishing and prepress approval.
Acceptance: one representative apparel order and one print order traced from approved quote to QC and delivery with actual evidence.

### WS-08 — Customer operations
- Implement consent-aware communication records and follow-up queues.
- Add customer-visible order status and after-sales workflow.
- Define returns, complaints, warranty/quality claims and resolution records.
Acceptance: communication preferences are enforced; every case has owner, status, timestamps and resolution.

### WS-09 — Platform reliability
- Execute backup/restore drills on the hosted target.
- Define RPO/RTO based on business impact.
- Add structured logs, health checks and alerts without leaking personal data.
- Add migration strategy and rollback rehearsal.
- Complete security, performance, accessibility and browser/device tests.
Acceptance: restore evidence meets approved RPO/RTO; no open critical/high blocker; rollback is rehearsed.

### WS-10 — Analytics, reporting and observability
- Implement a server-side metrics layer over authoritative commerce, catalogue, enquiry, production, identity and audit records; do not calculate business KPIs from browser state or demo fixtures.
- Define versioned KPI contracts: gross confirmed sales, paid-order value, purchase-request volume, enquiry-to-quotation conversion, quotation acceptance, average order value, cancellation/refund rate, stock availability, low-stock exposure, production lead time, on-time fulfilment, defect/rework rate and service response time.
- Keep requested/pending purchase values separate from paid revenue; exclude unverified prices, historical imports and unpaid requests from revenue.
- Provide role-scoped dashboards: owner/admin global; sales and customer support limited to assigned/authorized customer and enquiry scope; production limited to production scope; finance limited to payment/settlement data; audit read-only.
- Add time-window filters, comparisons, drill-down to source records, exportable CSV/PDF reports and scheduled report generation only after authorization, retention and delivery controls are defined.
- Add operational telemetry for API availability/latency/error rate, database readiness/size/backup age, queue/backlog, payment callback failures, authentication anomalies and resource consumption.
- Separate technical health signals from business KPIs. Define alert thresholds, severity, deduplication, escalation owner and acknowledgement history; do not expose secrets or unnecessary personal data in logs.
- Record metric definition, source tables, timezone, currency, aggregation window, freshness timestamp and calculation version with each report.
Acceptance: KPI values reconcile to authoritative records on deterministic fixtures; role-boundary tests prove no cross-scope leakage; time-window and currency semantics are documented; dashboards have empty/error/stale states; telemetry and alerts are exercised in a non-production environment.

### WS-12 — AI receptionist and customer operations
- Deliver a Nematisport-domain receptionist for sportswear, combat apparel, custom production, printing, wholesale, quotation discovery and customer support.
- Ground business claims only in approved, provenance-tracked knowledge and authoritative catalogue/order records; never invent price, stock, capacity or delivery commitments.
- Provide admin-only knowledge import, source review, publication, version/provenance metadata and retrieval evaluation.
- Persist consent-aware conversations and create traceable support tickets with controlled status transitions.
- Provide role-protected management metrics and ticket queues; keep private conversation data out of public APIs.
- Keep model provider credentials server-side and provider-portable; no production provider is selected by this workstream.
Acceptance: Persian/English critical flows pass; imported content remains pending until approved; prompt-injection content cannot override system policy; ticket transitions and authorization tests pass; SQLite/PostgreSQL schema parity passes; exact-head CI and privacy review are evidenced. Production activation additionally requires approved privacy/retention policy and configured model endpoint.

### WS-11 — Commercial release
- Approve legal pages, privacy, terms, returns, shipping and data retention.
- Verify domain, TLS, email/contact and customer support process.
- Confirm real product, price, capacity and delivery data.
- Prepare release notes, incident handling, backup ownership and support rotation.
Acceptance: all release gates signed by accountable owner; release artifacts and rollback evidence are available.

## 4. Release blockers
SEC-02, SEC-03, DATA-01, OPS-01, PAY-01, QA-01, PROD-01 and LEGAL-01 remain subject to the evidence recorded in docs/REMEDIATION-REGISTER.md. Analytics must not report pending purchase requests as paid revenue. A green build alone is not commercial readiness.

## 5. Execution control
Every task requires a branch, acceptance criteria, risk classification, focused tests, full CI evidence and a closure decision. Do not merge a PR with unresolved conflicts, failed or pending required checks, or an unreviewed security/data-integrity risk. Material implementation and operational changes must update the relevant domain document and remediation evidence.
