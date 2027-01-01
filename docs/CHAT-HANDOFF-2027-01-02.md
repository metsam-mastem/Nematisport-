# Nematisport — Chat Handoff and Continuation State

**Snapshot date:** 2027-01-02  
**Repository:** https://github.com/metsam-mastem/Nematisport-  
**Active branch:** `feat/responsive-commerce-experience`  
**Pull request:** https://github.com/metsam-mastem/Nematisport-/pull/153  
**Last implementation head before this handoff document:** `3ec7588e2d94b1ad34e6db67192bc401375a38cb`  
**PR state at last verified read:** OPEN, mergeable, not merged.  
**Main comparison at last verified read:** 141 commits ahead, 0 behind.  
**User authorization boundary:** user authorized continuation and delegated the decision about whether this chat can be deleted. This is NOT authorization to merge the PR, deploy production, migrate live data, activate payments, or change provider infrastructure.

## 1. Verified completion

The following three workflows passed on implementation head `ad3296b590a11361a17f2ea1df7d0b0b43678828`:

- CI: https://github.com/metsam-mastem/Nematisport-/actions/runs/53197480621
  - Unit tests, typecheck, lint, dependency audit, Next.js build.
  - Protected API route integration against isolated production server.
  - Docker Compose validation, production Docker image build, container/database readiness smoke test.
- Security: https://github.com/metsam-mastem/Nematisport-/actions/runs/53197480597
  - Dependency advisory audit and CodeQL JavaScript/TypeScript.
- PostgreSQL integration: https://github.com/metsam-mastem/Nematisport-/actions/runs/53197480546
  - PostgreSQL migrations, idempotency, constraints/types, SQLite/PostgreSQL parity, rollback/reapply, runtime and transaction integration.

All three workflows were completed successfully and targeted the same implementation commit. Subsequent commits `d2fcf6a` and `3ec7588` only updated documentation/status; they do not alter application runtime code. CI must still be checked for the final documentation-only head if GitHub starts new runs.

## 2. Implemented scope

- Responsive storefront experience and associated tests.
- Versioned quotation lifecycle, protected issue/read/decision APIs, ownership enforcement, customer-only acceptance/rejection, idempotency, immutable accepted quotations, inquiry-state synchronization and audit events.
- Custom RBAC with scoped permissions, role assignment checks, self-assignment restrictions, critical permission validation and session invalidation.
- Draft financial journal foundation with integer arithmetic and balanced-entry validation; not a live ledger posting system.
- Additive monetary normalization for catalogue variants, commerce orders, order items, payment transactions and cart checkout aggregates/items.
- Exact legacy Toman-to-IRR minor-unit conversion by integer multiplication (×10); legacy `*_toman` fields retained for compatibility.
- SQLite dual-write/reconciliation/currency controls and PostgreSQL BIGINT migration with constraints and indexes.
- Migration preflight, backup/snapshot audit work and related tests/docs.

## 3. Remaining work — ordered execution plan

### P0 — final repository state verification
1. Fetch current PR head and compare branch with main.
2. Check CI, Security and PostgreSQL integration for the exact latest head. Documentation-only commits may not trigger all workflows; do not infer PASS from a previous SHA.
3. Confirm PR checks are green and PR remains mergeable.
4. Keep PR open unless the user separately gives explicit merge approval.

### P1 — preview and manual acceptance
1. Obtain a fresh Vercel Preview for the current head. Previous preview deployment attempts hit the Vercel Free daily deployment request quota; old preview URL is stale relative to current branch.
2. Run browser acceptance across mobile and desktop: storefront navigation, inquiry submission, admin role management, quotation issue/read/accept/reject, authorization denial cases, responsive layouts and error states.
3. Record evidence and defects in the repository. Do not mark browser acceptance PASS without actual browser execution.

### P2 — normalized money contract cutover
1. Update all order/customer/payment repository reads and writes to the normalized currency + integer minor-unit model.
2. Define/document provider amount units and adapter contracts; do not activate live payment.
3. Implement exact per-line discount/tax allocation and immutable price snapshots.
4. Ensure currency consistency across order, line and payment transaction.
5. Keep compatibility dual-write and reconciliation; test idempotent backfill and rollback.
6. Only after these pass, implement atomic/idempotent quotation-to-order conversion with unique quotation reference and audit event.
7. Test accepted-quotation prerequisite, customer consent, duplicate retries, concurrency and full transaction rollback.

### P3 — live migration and release
1. Obtain owner-approved provider/database credentials and a verified immutable production snapshot.
2. Perform backup/restore rehearsal, row/FK/hash/monetary reconciliation, bounded resumable import and quarantine review.
3. Use disposable/staging infrastructure first. Production cutover requires separate explicit approval.
4. Production deploy, payment activation and data import remain disabled until authorized.

## 4. Explicit constraints

- Do not merge PR #153 without explicit merge authorization.
- Do not deploy production or alter production DNS/provider settings.
- Do not run live database migrations or import customer/business data.
- Do not enable external payment provider calls.
- Do not claim a fresh preview exists until the current head has a READY deployment.
- Preserve additive changes; avoid destructive overwrite/deletion.
- Report PASS only with exact-head evidence. Use FAIL / NOT RUN / BLOCKED accurately.

## 5. Chat deletion readiness

The project state, implementation summary, exact workflow evidence, remaining gates and continuation sequence are now persisted in this repository document and the linked status documents. The chat itself is not required as the sole source of project state.

**Chat deletion readiness: READY AFTER verifying this file is committed on the active branch and its URL opens.** Deleting the chat does not mean the Nematisport project is finished or production-released. Continue the project from this document and PR #153.

## 6. Resume instruction

Start by reading this document, `docs/PROJECT-STATUS.md`, `docs/ORDER-CONVERSION-MONEY-UNIT-GAP-2027-01-01.md` and `docs/PERSISTENCE-MIGRATION-INVENTORY.md`; then inspect current PR #153 head and exact-head workflow runs. Resume at P0 without asking the user to repeat this context.
