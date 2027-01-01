# Finance, Audit & Workforce Access Architecture
**Date:** 2027-01-01  
**Status:** Architecture baseline and target definition  
**Scope:** Nematisport management platform

## 1. Objective and acceptance boundary

Introduce a secure employee lifecycle and role/permission system, then deliver finance, accounting operations and audit workspaces for managers and accountants. The manager must be able to create, activate, suspend, deactivate and revoke employee access without changing application code.

This document defines the current state (START) and intended state (TARGET). It is not a claim that the target functionality is already implemented.

## 2. START — observed architecture

```mermaid
flowchart TD
  A[OIDC identity] --> B[Identity user]
  B --> C[Identity role bindings]
  C --> D{Role}
  D -->|customer| E[Customer permissions]
  D -->|manager + scope| F[Scoped manager portal]
  D -->|admin| G[Admin permissions]
  F --> H[Orders / Inquiries / Catalog / Production / Reports]
  G --> I[Staff management / Roles / Audit read]
  J[SQLite local DB] --> K[Orders / Inquiries / Payments / Audit events]
  L[PostgreSQL migrations/runtime] -. separate persistence path .-> J
```

### Verified baseline

- Identity roles are currently limited to `customer`, `manager`, and `admin`.
- Manager permissions are scope-bound; the manager role is not a general staff role.
- Admin currently has broad permissions including staff management, role assignment/revocation, report access and audit read.
- Identity role bindings are persisted separately from identity sessions.
- Order inquiries, commerce orders, payments and generic audit events exist in the SQLite schema.
- The current inquiry workflow has status transitions, but the inspected schema does not establish a complete quotation, general-ledger or double-entry accounting subsystem.
- A generic audit event table exists; that alone does not prove complete, tamper-evident financial audit history.
- The repository contains PostgreSQL support and parity tooling, but each finance feature must be verified against both runtime paths before being called production-ready.

## 3. TARGET — intended architecture

```mermaid
flowchart TD
  A[OIDC / Identity] --> B[Employee lifecycle]
  B --> C[User account status]
  B --> D[Role assignments]
  D --> E[Permission policy engine]
  E --> F[Resource + scope + action checks]
  F --> G[Manager workspace]
  F --> H[Accountant workspace]
  F --> I[Auditor workspace]
  G --> J[Staff / roles / approvals / operations]
  H --> K[Cash & bank / receivables / payables]
  H --> L[Invoices / expenses / journals / reconciliation]
  H --> M[Financial reports / period close]
  I --> N[Read-only audit evidence / change history]
  K --> O[Accounting subledger]
  L --> O
  O --> P[Balanced general ledger]
  P --> Q[Trial balance / P&L / Balance sheet / Cash flow]
  B --> R[Append-only security & access events]
  D --> R
  O --> S[Append-only accounting events]
  S --> T[Audit trail + export]
```

## 4. Security and accounting invariants

1. Deny by default; authorize every server-side request and every object access.
2. Separate role, permission, scope, field visibility and record ownership.
3. No shared employee accounts. Each employee has an individually attributable identity.
4. Disabling an employee blocks new sessions and revokes existing sessions.
5. The manager can manage employees and assign only roles within their delegation ceiling; no self-elevation and no unrestricted admin grant.
6. Accountant permissions do not imply staff administration, role administration, system settings or audit-policy changes.
7. Auditor is read-only and cannot create, amend, approve, post, delete or export unrestricted sensitive data unless explicitly granted.
8. Financial documents use draft → review → approved/submitted → reversal/amendment lifecycle. Posted ledger rows are never silently edited or deleted.
9. Every journal posting balances: total debit equals total credit in the same functional currency and posting batch.
10. Amounts use integer minor units with an explicit ISO currency code; never assume all amounts are toman.
11. Closed periods reject backdated postings. Exceptions require a separate privileged permission and an auditable reason.
12. Customer-visible messages, internal notes, access events and accounting audit events are distinct data classes.
13. SQLite deployment is single-host only. Multi-instance deployment must use verified PostgreSQL runtime, transaction isolation, uniqueness/idempotency and recovery tests.

## 5. Employee and role hierarchy

```text
Platform Owner / System Administrator
└── Business Manager
    ├── Operations Manager
    │   ├── Sales / Order Staff
    │   ├── Production Staff
    │   └── Inventory Staff
    ├── Finance Manager / Controller
    │   ├── Accountant
    │   └── Accounts Payable / Receivable Clerk
    ├── Auditor (independent, read-only)
    └── Customer Support
```

The hierarchy is organizational, not an automatic inheritance of permissions. Access is explicitly granted through permission policies and scoped assignments.

## 6. Deployment boundary

The first delivery is an internal management and finance operations module. It must not be represented as jurisdiction-certified statutory accounting, tax filing or payroll until local legal requirements, chart of accounts, tax rules, invoice requirements and accountant acceptance have been validated for each operating country.

## 7. Definition of completion

The target is complete only when:
- staff lifecycle and role assignment work end-to-end;
- every finance API and page enforces server-side permissions;
- accountant and auditor isolation tests pass;
- all financial posting paths enforce balanced entries and immutable corrections;
- SQLite and PostgreSQL schema/runtime parity is verified for supported deployment profiles;
- manager, accountant and auditor workflows pass integration tests;
- backup/restore and period-close controls are exercised;
- no critical security or accessibility issue remains open.
