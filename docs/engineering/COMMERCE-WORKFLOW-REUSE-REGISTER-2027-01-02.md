# Nematisport — Commerce Workflow and OSS Reuse Register

**Date:** 2027-01-02  
**Purpose:** Reuse mature source code to accelerate the existing Next.js storefront without importing an incompatible second commerce platform.  
**Current adoption state:** Selective architecture review complete; no external application repository has been bulk-copied into Nematisport.

## Decisions

| Candidate | Source / observed stack | License evidence | Reusable value | Decision |
|---|---|---|---|---|
| Medusa core | https://github.com/medusajs/medusa — TypeScript/Node commerce modules, workflows, providers, admin APIs | Repository LICENSE says MIT except materials identified by ENTERPRISE-LICENSE.md | Commerce domain boundaries, workflow orchestration, idempotent service patterns, provider adapters | **Reference + selective implementation.** Do not copy Enterprise RBAC/OIDC/audit material. Do not replace current Next.js app with Medusa merely to obtain a cart. |
| Medusa Next.js starter | https://github.com/medusajs/nextjs-starter-medusa — observed package uses Next.js 15.3.9 and React 19.0.5 | Verify the exact starter revision's root license before copying individual files | Product listing/detail, cart interaction and storefront integration patterns | **Pattern reference.** Runtime versions are close but not identical to Nematisport (Next.js 15.5.7 / React 19.1.1); test every port. Avoid importing its Stripe/Medusa backend assumptions. |
| Payload | https://github.com/payloadcms/payload — Next.js-native CMS/application framework | `packages/payload/package.json` declares MIT; exact template files still need their own revision/license review | Admin content modelling, upload/media workflows, editorial product management | **Reference only for now.** Current repository has its own identity, database and API contracts. Full Payload adoption would add a second admin/data layer and migration burden. The inspected package is `4.0.0-beta.15`; do not adopt beta core blindly. |
| Saleor Storefront | https://github.com/saleor/storefront — Next.js storefront with GraphQL code generation, Vitest and Playwright E2E | Root LICENSE is FSL-1.1-ALv2, with a Competing Use restriction and Apache 2.0 future license after two years | E2E organization, design-token checks, checkout navigation test patterns | **Do not copy into commercial Nematisport without legal review.** Reimplement generic test ideas independently; do not transplant FSL-licensed application source. |
| Vercel Commerce | https://github.com/vercel/commerce — Next.js 15.6 canary, React 19, Tailwind 4 in inspected package | Verify repository-level license and exact file notices before copying | Storefront component organization and Next.js commerce presentation patterns | **Reference only.** Inspected package uses a Next.js canary and Tailwind 4; Nematisport currently uses stable Next.js 15.5.7 and does not share the full dependency setup. |
| Playwright | https://github.com/microsoft/playwright — browser automation and E2E test runner | Repository LICENSE is Apache-2.0 | Real browser journeys, responsive viewport checks and test automation | **Recommended test dependency**, subject to pinned version, lockfile update, browser installation and CI runtime budget. Not installed by this register. |

## Upstream files and revisions

The source review used public repository metadata and package/license files on 2027-01-01. The inspected default branches were Medusa `develop`, Medusa starter `main`, Payload `main`, Saleor Storefront `main`, Vercel Commerce `main`, and Playwright `main`.

**No source file is marked as adopted yet.** Before copying any code, create a follow-up entry with:
- exact upstream commit SHA or immutable release tag;
- exact source file paths;
- SPDX license and required notice text;
- SHA-256 of the imported source snapshot;
- local modifications and destination paths;
- dependency and security review;
- tests proving Nematisport compatibility;
- upgrade and removal plan.

## Immediate implementation choices

1. Keep Nematisport's existing Next.js storefront, SQLite/PostgreSQL adapters, identity system and purchase-request endpoint.
2. Use Medusa as a commerce-domain reference only; implement the missing quotation, reservation and order state transitions against Nematisport's own data contracts.
3. Use Payload as an admin/CMS reference, not as a second source of truth.
4. Do not import Saleor Storefront source under FSL-1.1-ALv2 without legal clearance.
5. Add Playwright E2E tests as a test-only dependency after updating the package lock and validating Node.js 22 / Next.js 15 compatibility.
6. Do not copy payment, inventory, identity or RBAC code without a full review of its trust boundaries and migration semantics.

## Attribution and compliance

This document is an evaluation register, not a license grant. A package's license does not automatically cover every bundled asset, logo, template, dependency, generated file or separately licensed module. Retain all upstream copyright and license notices when source is eventually adopted.


## Source-code inspection: Medusa workflow engine

**Inspected upstream revision:** `medusajs/medusa@15f04e74b17149bd7dd6eaaa5918def52d85d74b` (MIT scope subject to the repository's Enterprise boundary above).

Exact source files inspected:
- `packages/core/workflow-engine/ARCHITECTURE.md` — durable checkpoints, single-owner leases, retries, reverse-order compensation, crash recovery and transactional outbox.
- `packages/core/workflows-sdk/src/utils/composer/create-workflow.ts` — deterministic workflow composition and stable transaction identity.
- `packages/core/core-flows/src/payment/workflows/refund-payment.ts` — caller-provided idempotency key, amount validation, order locking and ordering irreversible provider actions after local preconditions.
- `packages/core/core-flows/src/cart/steps/compensate-payment-if-needed.ts` — compensating action when cart completion fails after payment.

**Nematisport implementation mapping (design decision, not a claim of copied code):**

| Medusa source pattern | Nematisport target | Immediate rule |
|---|---|---|
| Persisted workflow checkpoints and run states | quote/order lifecycle records | Persist each business transition; never treat an in-memory promise as durable work. |
| Ownership lease + lock | inventory reservation / order mutation | One active owner per reservation; reject stale concurrent writes. |
| Idempotency key forwarded to provider | checkout, reservation and later payment callbacks | Same key + same request returns prior result; same key + different payload is rejected. |
| Compensation in reverse order | stock reservation and payment lifecycle | Define release/cancel/refund compensation before enabling irreversible steps. |
| Transactional outbox | order, payment and fulfilment events | Publish only after the database transaction commits; consumers must tolerate duplicate delivery. |
| Workflow version registry | long-running business jobs | Persist workflow version and reject incompatible workers rather than resuming with changed semantics. |

**Reuse decision:** do not import the Medusa workflow engine as a dependency. Its PostgreSQL-backed runtime, leases, timers, event bus and worker lifecycle are substantially larger than the current application. Port the small domain invariants into Nematisport's existing SQLite/PostgreSQL adapters, preserving its identity and schema. First implementation slice should be a durable catalogue decision ledger and guarded publication transaction; checkout reservation/payment compensation comes later.

**Important boundary:** Nematisport's existing `evaluateCatalogApproval` is a pure evaluator only. The existing `catalog-review` page is read-only. Neither is evidence that durable approval decisions or publication mutations exist.


## 2027-01-02 integration status

The original PR #153 is now merged. Its commerce/RBAC/money changes are integrated and verified. The catalogue decision ledger remains in PR #158 and is not merged. The intended first workflow slice remains durable, human-gated catalogue decisions; publication is a separate future transaction requiring fresh commercial, inventory and media-rights evidence.

Current engineering acceleration sources evaluated separately: OpenHands Software Agent SDK (isolated execution), OpenHands AgentSandbox warm pools (Kubernetes/gVisor/Kata options), Open-SWE/Robin (issue-to-PR orchestration patterns), actionlint (workflow static validation) and OpenSSF Scorecard (supply-chain posture). None has been installed as an agent runtime in this application.

## Source-code boundary and attribution

The Medusa source inspection used immutable revision `15f04e74b17149bd7dd6eaaa5918def52d85d74b`. Inspected files were architecture documentation and source files for workflow composition, refund payment and compensation. No Medusa code was copied. The source patterns are independently described as design decisions above; preserve the repository's Enterprise license boundary when evaluating any future source reuse.
