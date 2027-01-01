# Nematisport Fast-Track Audit and OSS Reuse Plan

**Date:** 2027-01-02  
**Repository:** `metsam-mastem/Nematisport-`  
**Baseline:** `main@9c226d73dd1b1b4b93039fbbcab14061fa00dc56`  
**Status:** Initial repository audit and source-reuse plan; implementation gates remain evidence-driven.

## 1. Executive direction

Nematisport is already a substantial Persian-first bilingual commerce and operations application, not a greenfield storefront. Preserve its Next.js/React application, current domain contracts, identity boundary, SQLite/PostgreSQL adapters, media provenance and CI. Accelerate by adopting bounded components and proven domain patterns; do not replace the application wholesale with an ERP or commerce framework.

Primary business scope:
- Sportswear and combat-sports apparel catalogue, variants and custom orders.
- Quotation, customer approvals, purchase requests, inventory and fulfilment.
- Garment production, printing, finishing, subcontracting and quality control.
- Customer support and domain-specific AI receptionist.
- Admin operations, reporting, audit and deployable web/PWA/native clients.

## 2. Repository baseline observed

- Public repository; default branch `main`; JavaScript/TypeScript.
- Next.js 15, React 19, TypeScript; package scripts include build, lint, typecheck, unit tests, API integration tests and PostgreSQL integration checks.
- Recursive Git tree: 415 entries, not truncated at inspection.
- Existing application surfaces include storefront, collections, products, portfolio, studio, account, checkout, manager, admin, AI receptionist and protected API routes.
- Existing domain foundations include order inquiry/studio, identity/RBAC, catalogue approval/review, AI receptionist, Zarinpal adapter, SQLite persistence, PostgreSQL runtime/schema, Telegram media provenance, backup/restore and migration preflight.
- Repository metadata at inspection: 15 open issues. This is a point-in-time count, not a statement that all issues are actionable or unique.
- Root README explicitly says stock-reserving orders, external payment callbacks and native Android APK are not yet enabled/delivered.
- Existing remediation register has release blockers for trusted ingress/distributed rate limiting, live OIDC/MFA/recovery, catalogue data verification, backup/restore drill, payment lifecycle, E2E/device acceptance, manufacturing/print traceability and legal approval.

## 3. Open work: preserve the existing PR graph

Do not overwrite or duplicate work already in progress.

| PR | Current scope | Handling |
|---|---|---|
| #153 | Commercial operations, scoped authorization, quotation lifecycle | Active non-draft implementation; inspect exact-head CI and review before merge |
| #158 | Durable catalogue decision ledger | Draft; exact-head checks reported passing in its description; owner review required |
| #160 | Import review queue contract | Draft; parent of #161; verify checks |
| #161 | Queue persistence and protected admin UI | Draft; stacked on #160; merge sequence #158 → #160 → #161 after independent checks |
| #156 | Storefront completion control and OSS register | Documentation-only; compare with this plan to avoid duplicate docs |
| #146 | Server installation bundle | Draft; mergeability currently false; resolve parent/conflict and exact-head checks |
| #147 | Android/Windows release targets | Stacked on #146; vertical slice is health probe only; authentication remains gated |
| #140 | Migration preflight streaming/type guards | Closed; parent dependency of #141 |
| #141 | Checkpointed SQLite→PostgreSQL rehearsal importer | Draft; merge only after #140 and PostgreSQL integration evidence |
| #142 | Evidence-based DB migration progress panel | Draft; dashboard is a snapshot, not live GitHub synchronization |

The API snapshot showed open PRs with dependencies. Do not merge a child before its parent. Do not interpret a closed PR as merged without checking its merged state and resulting commit.

## 4. Prioritized completion backlog

### P0 — Release integrity and data safety
1. Confirm actual hosting runtime, ingress, origin exposure, persistent storage and database topology.
2. Close trusted ingress/direct-origin and rate-limit verification (SEC-02); do not trust caller-supplied forwarding headers.
3. Qualify OIDC against a real staging provider; implement provider-backed MFA/step-up and recovery policy (SEC-03).
4. Complete catalogue provenance, evidence-backed approvals and publication gate; keep imported Telegram content non-purchasable until verified.
5. Complete SQLite snapshot audit, rehearsal import, row reconciliation, restore drill and rollback plan before any production DB cutover.
6. Keep payment callbacks disabled until signature validation, replay protection, idempotency and reconciliation are verified.
7. Approve privacy, terms, returns, shipping, retention and jurisdictional policies.

### P1 — Commercial operations
1. Finish quotation lifecycle and customer-only acceptance/rejection; preserve immutable quote revisions.
2. Implement order conversion only when currency/tax/discount snapshots and idempotency are safe.
3. Add inventory movements, reservations, expiry, cancellation and release as one auditable state machine.
4. Add supplier/procurement, customer follow-up, delivery and returns.
5. Add operational analytics from canonical persisted events, not synthetic demo values.

### P1 — Manufacturing and print execution
1. Product engineering: style/SKU, size-colour variants, BOM, material consumption and operation routing.
2. Garment workflow: sample approval → cutting → bundle/feeding → stitching → finishing → QC → packing → dispatch.
3. Printing workflow: artwork intake → preflight → proof approval → estimate → job ticket → print route → finishing → QC → delivery.
4. Track WIP quantities, material lots, waste, subcontracting, machine/worker capacity and job costing.
5. Keep garment MES and print MIS bounded contexts separate while sharing customer, quote, order, inventory and audit contracts.

### P2 — Product experience and release
1. Complete responsive RTL/LTR browser E2E and real-device acceptance.
2. Accessibility, performance, SEO, error/empty/loading states and content QA.
3. Native Android/Windows builds, signing, authentication and release automation; current health-only clients are not full native products.
4. Production observability, incident runbooks, backup automation and recovery objectives.

## 5. Open-source source register

Reuse strategy: prefer API integration, isolated services, or small independently licensed libraries. No source code is copied until the exact repository/package license (including an explicit LICENSE file where GitHub reports NOASSERTION), dependency licenses, security posture, maintenance activity and compatibility are checked.

| Candidate | Relevant use | License / boundary | Decision |
|---|---|---|---|
| [Medusa](https://github.com/medusajs/medusa) | TypeScript commerce modules, inventory, orders, workflows and admin extension patterns | GitHub API reports NOASSERTION for repository license; inspect package-level LICENSE/NOTICE before any reuse | High-value architecture/reference candidate; do not replace current app without migration case |
| [Vendure](https://github.com/vendurehq/vendure) | TypeScript/GraphQL catalogue, orders, stock, payments and extensible admin | GPLv3 core; paid features separate | Reference or separately deployed service only after license review |
| [Saleor](https://github.com/saleor/saleor) | Commerce backend and admin extension patterns | Core/dashboard BSD-3-Clause; storefront Paper has separate FSL-1.1-ALv2 terms | Reuse backend concepts; do not assume all ecosystem components share one license |
| [ERPNext](https://github.com/frappe/erpnext) | BOM, work orders, capacity, subcontracting, inventory, purchasing and accounting | GPL-3.0 | Strong manufacturing/ERP reference; evaluate as separate integration before embedding code |
| [Carbon](https://github.com/crbnos/carbon) | ERP/MRP/MES/QMS model, work orders, quoting, traceability and shared Postgres schema | GitHub API reports NOASSERTION; inspect repository license and maturity before adoption | High-priority technical evaluation for manufacturing bounded context |
| [PrintShopCRM](https://github.com/ColeLundstrom/printshopcrm) | Screen-print/embroidery/DTF quotes, proofs, production board, invoicing and job profitability | AGPL; network-use obligations require legal review | Functional reference or isolated service; do not copy into proprietary distribution without review |
| [py-impose](https://github.com/ManuYT-dev/py-impose) | PDF resizing, tiling and print-sheet imposition | GitHub API reports NOASSERTION; do not vendor until an explicit license is verified | Candidate for print-prepress worker behind a narrow API |
| [Laydown](https://github.com/damt-xyz/laydown) | N-up, booklet, trim/bleed and printer marks | AGPL-3.0 | Standalone tool/reference; do not embed without license decision |
| [ERP-TexTrac](https://github.com/Mohammed-Muzammil99/ERP-TexTrac) | Garment-stage workflow, WIP validation, QC and RBAC | Verify license, tests and maintenance | Domain workflow reference only pending technical audit |
| [ParaLogic Textile for ERPNext](https://github.com/ParaLogicTech/textile) | Textile roll-to-roll print orders, panels, repeat calculation and process WIP | GPL-3.0; requires ParaLogic fork | Useful domain reference; not a drop-in app for official ERPNext |

### Preferred acceleration choices

- Commerce: keep Nematisport's existing Next.js storefront and quotation/order work. Extract only missing proven workflow patterns from Medusa; evaluate a full commerce backend only if current domain code proves insufficient.
- Garment manufacturing: use ERPNext's documented BOM/work-order/capacity/subcontracting concepts as the initial domain checklist. Evaluate Carbon as a candidate for an isolated production service after verifying license and API fit.
- Print: use a small prepress worker (PDF inspection/imposition) behind an asynchronous job contract. Evaluate PrintShopCRM's job lifecycle as a reference, not a code transplant.
- Testing: add Playwright browser journeys and visual/accessibility checks only after inspecting current CI and dependency strategy.
- Data: keep PostgreSQL as the intended multi-user system of record only after rehearsed migration and operational restore evidence; do not add Redis unless the selected topology requires shared atomic limits/queues.

## 6. Proposed bounded architecture

```text
Next.js storefront / admin / customer portal
                 |
       Existing domain API contracts
                 |
  Identity + RBAC + audit + idempotency
                 |
       PostgreSQL system of record
          /         |          \
   Commerce     Production     Support/AI
   catalog      Garment MES    Knowledge/tickets
   quotes       Print MIS      Consent/reporting
   orders       QC/WIP         Human escalation
          \         |          /
       Async jobs / event outbox
                 |
   Media + artwork + delivery artifacts
```

This is a target architecture, not a claim that the current deployment already implements it. Keep SQLite single-instance until the approved database cutover is completed.

## 7. Immediate implementation sequence

1. Reconcile active PR dependencies and exact-head CI; do not duplicate them.
2. Complete catalogue queue publication gate and operator workflow.
3. Finish commercial quotation lifecycle and inventory state machine.
4. Execute safe database rehearsal and operational restore drill.
5. Implement garment and print domain contracts with test fixtures.
6. Add the first end-to-end journey: customer brief → quote → approval → materials reservation → work order → QC → dispatch.
7. Add a second journey: artwork upload → preflight → proof → print estimate → job ticket → production → delivery.
8. Close release security and real-device acceptance before enabling production features.

## 8. Acceptance and reporting rules

- Every task has owner, scope, dependency, acceptance criteria, risk and evidence link.
- Separate implementation progress from verification progress.
- PASS requires exact-head CI or inspectable staging evidence; code presence is not PASS.
- Demo fixtures are never live commercial data.
- Never activate payments, stock reservation, public native authentication or production migration by documentation alone.
- Keep a source manifest containing repository URL, commit/tag, license, files imported, modifications, notices and security review.
- Preserve all current data and branches; use additive, reversible migrations and dedicated feature branches.

## 9. External references

- Medusa: https://docs.medusajs.com/
- Vendure: https://docs.vendure.io/
- Saleor: https://docs.saleor.io/
- ERPNext manufacturing: https://docs.frappe.io/erpnext/user/manual/en/manufacturing
- Carbon: https://github.com/crbnos/carbon
- PrintShopCRM: https://github.com/ColeLundstrom/printshopcrm
- py-impose: https://github.com/ManuYT-dev/py-impose
- Laydown: https://github.com/damt-xyz/laydown
- Playwright: https://playwright.dev/docs/intro

---
This document is an execution plan and initial audit snapshot. Re-check live branches, PRs, CI, issues, license files and current deployment evidence before each implementation or release decision.
