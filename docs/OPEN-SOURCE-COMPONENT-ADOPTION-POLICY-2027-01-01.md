# Open-Source Component Reuse & Adoption Policy
**Date:** 2027-01-01  
**Target:** Nematisport / feat/responsive-commerce-experience  
**Decision:** Reuse verified, license-compatible components selectively; do not bulk-copy repositories.

## 1. Decision

Copying an entire external repository into Nematisport is not the preferred implementation strategy. It imports unrelated assumptions, transitive dependencies, data models, authentication boundaries, migrations, UI conventions and release obligations. It can also introduce incompatible licenses and create a second platform that must be maintained.

The preferred method is **selective component adoption**:
1. Identify a concrete missing capability in Nematisport.
2. Select the smallest mature upstream component that provides it.
3. Inspect the exact source revision, license, dependency tree, security history, supported runtime and data model.
4. Prototype it in an isolated branch or adapter boundary.
5. Write compatibility and regression tests before integration.
6. Port only the minimal compatible implementation, or consume a maintained package when that is safer.
7. Preserve upstream attribution and license notices.
8. Record source URL, repository, commit/tag, file paths, license, modifications, dependencies and local tests in a third-party component register.
9. Keep an upgrade path or documented fork-maintenance policy.
10. Remove nothing from the existing application merely to fit an upstream project.

## 2. Source evaluation

| Source | License / boundary | Useful patterns | Decision for Nematisport |
|---|---|---|---|
| Medusa | Core MIT; repository explicitly identifies Enterprise Edition packages including RBAC, OIDC and audit as commercial-license material | Modular commerce domains, provider adapters, workflows, event bus, webhooks, admin APIs and integration testing | Adopt architectural patterns and independently implemented interfaces. Do not copy Enterprise RBAC/OIDC/audit packages without a commercial license. Do not migrate the current Next.js application to Medusa as a shortcut. |
| ERPNext | GPL-3.0 repository | Double-entry accounting, accounting dimensions, bank reconciliation, payment allocation, audit-oriented workflows, manufacturing and inventory | Use as a functional/domain reference. Do not copy its application code into this project unless a deliberate GPL distribution/compliance decision is made. Consider a separate ERPNext deployment and API integration only if the operational case justifies it. |
| Odoo Community | LGPL-3.0 for Community source; verify each addon and edition boundary independently | Accounting, access groups, record rules, employee administration, external APIs | Use as a reference and possible separately deployed integration. Review each addon license and Enterprise boundary before reuse. |
| OWASP guidance | Documentation / cheat-sheet terms; check individual repository terms if code is reused | Webhook authentication, replay prevention, least privilege, secret management | Apply security requirements and test cases; do not import a large framework. |

## 3. Candidate capability map

### Adopt patterns / implement locally
- Permission catalog: resource + action + scope, deny by default, server-side enforcement.
- Role templates with custom role composition, explicit grant/revoke history and separation of duties.
- Integration registry with health state, secret references and scoped service identities.
- Webhook inbox with signature validation, timestamp tolerance, unique provider event IDs and replay prevention.
- Transactional outbox with bounded retries, dead-letter visibility and idempotent handlers.
- Accounting journal with balanced debit/credit entries, immutable posted entries, reversal entries and period controls.
- Bank statement import with source hashes, external references, duplicate detection and reconciliation.
- Quotation revisions and accepted-version conversion to orders.
- Append-only audit records with access controls and redacted exports.

### Keep as separate services or adapters
- ERPNext / Odoo accounting if the project later chooses a full external ERP.
- Payment provider adapters such as Zarinpal.
- Email, SMS and messaging providers.
- Bank statement import and institution-specific APIs.
- Android and Windows native clients using the same versioned HTTPS API.

### Do not bulk-import
- A full ERPNext or Odoo application tree.
- Medusa's complete server/admin stack into the existing Next.js project.
- Enterprise-only modules whose license is not compatible.
- Database migrations without a verified mapping and rollback plan.
- Provider SDKs or secrets into browser/native bundles.
- UI screens without their permission model, server APIs, validation and tests.

## 4. Compatibility gates

Every candidate must pass:
- License and notice compatibility.
- Runtime compatibility with Node.js 22 / Next.js 15 / React 19 and current persistence adapters.
- Dependency and supply-chain review.
- Data-model fit with existing SQLite and PostgreSQL parity rules.
- OIDC/session integration without bypassing current identity validation.
- Server-side authorization on every read/write endpoint.
- No direct database access from clients.
- Idempotency and concurrency tests for financial mutations.
- Accessibility and responsive UI checks for admin surfaces.
- Build, typecheck, lint, unit, route integration and relevant persistence tests.

A component that fails a gate is rejected, isolated as a separately deployed service, or redesigned; it is not force-fitted.

## 5. Existing Nematisport baseline that must be preserved

The current codebase already has:
- OIDC identity mapping and session handling.
- Roles currently constrained to customer, manager and admin.
- Server-side permission checks via identity-access.
- Admin user listing, role assignment/revocation and user suspension routes.
- Audit event persistence.
- SQLite and PostgreSQL persistence work with schema-parity tooling.
- Zarinpal adapter code, while the payment API routes remain explicitly disabled.
- Telegram media ingestion with source validation and asset integrity checks.
- GitHub Actions and Vercel deployment integration.

These are not interchangeable with a generic upstream RBAC or ERP implementation. Any replacement must prove feature parity and migration safety first.

## 6. Required third-party component register

For every adopted code unit record:
- Component ID and capability.
- Upstream repository URL and exact commit/tag.
- Exact file paths or package name/version.
- SPDX license identifier and license text/notice location.
- Copyright and attribution obligations.
- Local modifications and patch reference.
- Direct/transitive dependencies and security review.
- Integration boundary and owner.
- Tests and known limitations.
- Upgrade/fork maintenance policy.

## 7. Execution checklist

- [x] Inspect current identity and role model before choosing external RBAC code.
- [x] Inspect Medusa repository structure and its MIT / Enterprise licensing boundary.
- [x] Inspect ERPNext GPL-3.0 licensing and functional scope.
- [x] Record selective-reuse policy and compatibility gates.
- [ ] Implement custom permission catalog without replacing existing identity/session validation.
- [ ] Add employee lifecycle tests and APIs.
- [ ] Add integration registry, outbox and webhook inbox.
- [ ] Add finance journal and reconciliation domain using independent domain logic.
- [ ] Decide separately whether an external ERP service is commercially and operationally justified.
- [ ] Add a third-party component register before any source code is imported.

## 8. References

- Medusa repository and license boundary: https://github.com/medusajs/medusa
- Medusa repository guidance for custom modules and RBAC: https://github.com/medusajs/medusa/blob/develop/AGENTS.md
- ERPNext repository and GPL-3.0 license: https://github.com/frappe/erpnext
- Odoo external API documentation: https://www.odoo.com/documentation/20.0/developer/reference/external_api.html
- OWASP Webhook Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html

## 9. Safety boundary

This policy does not import third-party code, add dependencies, alter production data, switch databases, activate payment providers, merge PRs or deploy. It defines the safe adoption method for subsequent implementation.
