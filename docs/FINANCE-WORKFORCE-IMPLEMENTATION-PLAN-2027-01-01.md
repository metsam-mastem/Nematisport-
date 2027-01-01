# Finance & Workforce Access Implementation Plan
**Date:** 2027-01-01  
**Status:** Planned / implementation not yet verified

## 1. Delivery sequence

### Phase 0 — Baseline and contract
- [x] Inspect current identity roles and permission model.
- [x] Inspect SQLite finance-adjacent tables and current audit-event storage.
- [x] Record START and TARGET architecture.
- [ ] Inventory every manager/admin API route and its authorization check.
- [ ] Map SQLite and PostgreSQL migration/runtime parity.
- [ ] Define data retention, currency, tax and fiscal-period assumptions.

### Phase 1 — Employee lifecycle and access control
- [ ] Add employee profile and employment status: invited, active, suspended, disabled, terminated.
- [ ] Add invite/activation flow with expiring, single-use token; do not email credentials.
- [ ] Add role catalog and permission catalog with stable identifiers.
- [ ] Add role bindings with scope, effective date, expiry and grantor.
- [ ] Add permission evaluation for role + action + resource + scope + field.
- [ ] Add manager delegation ceiling and separation-of-duties rules.
- [ ] Add activation/deactivation and revoke-all-sessions operation.
- [ ] Add access history: invite, activate, suspend, disable, role grant/revoke, session revoke.
- [ ] Add employee directory, profile, access matrix and status controls.
- [ ] Add tests for privilege escalation, self-assignment, inactive users, cross-scope access and revoked sessions.

### Phase 2 — Manager workspace
- [ ] Staff directory and employee detail.
- [ ] Create employee / send invite.
- [ ] Activate, suspend, disable and re-enable account.
- [ ] Assign and revoke roles.
- [ ] Scope assignment by department, business unit or permitted record set.
- [ ] Permission preview: “what can this user access?”
- [ ] Access review and expiring-grant report.
- [ ] Approval queue for sensitive grants and financial actions.
- [ ] Audit timeline for employee and permission changes.

### Phase 3 — Accountant workspace
- [ ] Finance overview: cash position, receivables, payables, overdue items.
- [ ] Cash and bank accounts.
- [ ] Customer invoices and credit notes.
- [ ] Supplier bills and debit notes.
- [ ] Expense claims and expense approvals.
- [ ] Incoming/outgoing payments and allocations.
- [ ] Bank statement import and reconciliation.
- [ ] Chart of accounts and journal entries.
- [ ] Cost centers, projects and departments.
- [ ] Tax configuration and invoice tax breakdown.
- [ ] Trial balance, general ledger, profit & loss, balance sheet and cash flow.
- [ ] Period-end checklist, freeze and controlled reopen.
- [ ] Accountant export with scope and audit record.

### Phase 4 — Audit and financial controls
- [ ] Append-only journal and posting records.
- [ ] Source-document-to-ledger traceability.
- [ ] Immutable posted entries; correction via reversal/amendment.
- [ ] Dual control for payment release, refunds, write-offs and period reopen.
- [ ] Duplicate invoice/payment detection.
- [ ] Reconciliation difference queue.
- [ ] Audit evidence package and read-only auditor portal.
- [ ] Access and data export audit.
- [ ] Backup restore test and retention policy.

### Phase 5 — Quality, security and deployment
- [ ] Unit and integration test coverage for all permission boundaries.
- [ ] Negative tests for direct API access, guessed identifiers and cross-scope leakage.
- [ ] SQLite single-host deployment verification.
- [ ] PostgreSQL concurrency, idempotency and migration verification.
- [ ] Browser workflow and keyboard/accessibility verification.
- [ ] Performance tests for ledger/report queries.
- [ ] Security review and dependency audit.
- [ ] Production rollout checklist and rollback plan.

## 2. Initial role catalog

| Role | Intended access | Explicit exclusions |
|---|---|---|
| Business Manager | Operations dashboards, staff lifecycle within delegation, approval queue, business reports | No silent ledger edits; no self-elevation |
| Finance Manager / Controller | Finance configuration, review/approve postings, close periods, finance reports | No identity-admin powers by default |
| Accountant | Draft invoices/bills, payments, expenses, reconciliation, journals subject to approval | No staff administration, role grants, policy changes |
| AP/AR Clerk | Assigned supplier/customer balances, draft bills/invoices, payment allocation | No posting approval, no bank-account configuration |
| Auditor | Read-only financial records, access history, audit evidence | No create/update/delete/approve/post |
| Sales Staff | Own/assigned customer, inquiry, quote and order records | No ledger, bank or payroll access |
| Production Staff | Assigned production orders, material and completion updates | No customer financial details or bank data |
| Inventory Staff | Stock movement and stock reports within assigned scope | No finance posting or staff management |
| Customer Support | Customer profile and support tickets within assigned scope | No finance write or identity administration |

## 3. Permission model

Permission identifiers follow `domain:resource:action[:scope]`, e.g.:
- `finance:invoice:read:scope`
- `finance:invoice:create`
- `finance:invoice:submit`
- `finance:payment:approve`
- `finance:period:close`
- `finance:period:reopen`
- `finance:ledger:read`
- `finance:ledger:export`
- `audit:finance:read`
- `staff:employee:invite`
- `staff:employee:disable`
- `access:role:assign`
- `access:grant:approve`

Actions are separated: read, create, update, submit/post, approve, cancel/reverse, export, configure and administer. A broad “finance admin” switch must not silently grant all actions.

## 4. Financial data model target

Core records:
- `finance_accounts`: chart-of-accounts node, account type, currency constraints, active/frozen status.
- `finance_documents`: invoice, bill, expense, payment, credit/debit note, journal voucher.
- `finance_document_lines`: immutable line snapshots, quantity, unit, unit price, tax, discount and line total.
- `journal_entries` and `journal_entry_lines`: posting batch and debit/credit rows.
- `payment_allocations`: payment-to-invoice/bill allocation.
- `bank_statement_lines` and `reconciliations`: imported bank activity and matching decisions.
- `accounting_periods`: fiscal period and lock state.
- `finance_approvals`: actor, policy, amount threshold, decision and timestamp.
- `finance_audit_events`: append-only events referencing source documents and posting batches.

Posting invariant: sum(debit) = sum(credit) for each journal batch and currency. Posted records are immutable; corrections create reversal entries and replacement documents.

## 5. Approval matrix (initial proposal)

| Operation | Preparer | Finance Manager | Business Manager | Auditor |
|---|---:|---:|---:|---:|
| Draft invoice/bill | Yes | Yes | Optional | No |
| Submit/post ordinary document | No by default | Yes | No by default | No |
| Release payment | No | Approve | Threshold-based second approval | No |
| Refund / write-off | Request | Approve within limit | Second approval above threshold | No |
| Close period | Prepare checklist | Approve | Confirm | Read-only |
| Reopen closed period | Request | Recommend | Approve with reason | Review |
| Export financial data | Scoped | Scoped | Scoped | Read-only, audited |

All monetary thresholds remain configurable and disabled until business currency, legal entity, bank controls and local accounting policy are confirmed.

## 6. Open-source design references

- ERPNext role permissions and user permissions: role-level document actions plus user/record scope restrictions.
- ERPNext accounting: double-entry, source-document-to-general-ledger traceability, receivables/payables, reconciliation and period close.
- ERPNext immutable ledger: preserve posted entries and correct through reversal rather than destructive edits.
- Odoo access rights: administrator-controlled role/group access and separate user-level permissions.
- OWASP Authorization guidance: least privilege, deny by default, authorization on every request and object-level checks.

These are design references, not dependencies to copy wholesale. The implementation remains native to this repository and must respect its existing identity and persistence architecture.

## 7. Completion evidence

Each checkbox is marked complete only after implementation exists in the repository and the relevant tests pass. Documentation-only completion does not count as functional delivery. Production readiness additionally requires deployment verification and an accepted accounting configuration.
