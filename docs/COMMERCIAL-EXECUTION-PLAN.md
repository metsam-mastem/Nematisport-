# Commercial Execution Plan — Nematisport

**Document ID:** NMS-PLAN-001  
**Version:** 1.0.0  
**Baseline:** main at 0ec86cba593f062e2d9247197722f8c568abbf3e  
**Status:** Proposed execution baseline; changes require PR review.

## 1. Commercial outcome
Deliver a reliable, secure and operationally complete bilingual platform for sportswear, combat apparel, custom production and commercial printing. Convert verified enquiries into approved quotations, traceable orders, controlled production and confirmed fulfilment.

The initial commercial release may operate as an enquiry-and-quotation platform with payments disabled. It must not simulate capabilities that are not implemented or verified.

## 2. Scope boundaries
Included: storefront, bilingual UX, catalogue, customer enquiries, quotation workflow, order lifecycle, inventory, admin/RBAC, production/print operations, payment integration when qualified, delivery, audit, backup/restore, CI/CD and Android PWA runtime.

Excluded by policy: AI, LLMs, agents, prompt systems, model runtimes, inference APIs, model downloads and cloud AI integrations. Reconsideration requires a separately approved ADR.

## 3. Execution workstreams and gates

### WS-00 — Repository stabilization
- Reconcile open PRs and feature branches against latest main.
- Establish deterministic dependencies with reviewed package-lock.json and npm ci. Release packaging must fail closed until the lockfile exists.
- Restrict release workflow triggers to approved release refs.
- Establish CI quality gate: tests, typecheck, lint, dependency audit, build, secret scan and artifact provenance.
Acceptance: reproducible install from clean checkout; all checks evidenced; release workflow cannot publish from an unapproved feature branch.

### WS-01 — AI subsystem removal
- Remove Studio routes, UI, API, prompts/context/tools, model access helpers and tests.
- Remove local model installer/start scripts and model environment variables.
- Remove navigation and service-worker references.
- Reconcile README, runtime guides, architecture docs and roadmap.
- Scan repository for residual runtime references and imports.
Acceptance: no active AI runtime, route, navigation, model download, environment variable or executable setup instruction remains; all non-AI product routes build and pass tests.

### WS-02 — Catalogue integrity
- Define canonical Product, Variant, SKU, MediaAsset and PricePolicy schemas.
- Reconcile Telegram source posts to candidate products with explicit provenance.
- Add review states: imported, needs_review, verified, approved, published, rejected.
- Validate variant identity, image rights, stock source, price validity and update timestamp.
Acceptance: only approved records can appear as purchasable; every published field has provenance and owner approval.

### WS-03 — Identity and administration
- Select authentication compatible with deployment profile.
- Implement secure sessions, CSRF/origin protection and server-side authorization.
- Define least-privilege roles: Owner, Administrator, Catalogue Manager, Sales Operator, Production Operator, Finance Operator, Read-only Auditor.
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
- Execute backup/restore drills on target Android and hosted environments.
- Define RPO/RTO based on business impact.
- Add structured logs, health checks and alerts without leaking personal data.
- Add migration strategy and rollback rehearsal.
- Complete security, performance, accessibility and device tests.
Acceptance: restore evidence meets approved RPO/RTO; no open critical/high blocker; rollback is rehearsed.

### WS-10 — Commercial release
- Approve legal pages, privacy, terms, returns, shipping and data retention.
- Verify domain, TLS, email/contact and customer support process.
- Confirm real product, price, capacity and delivery data.
- Prepare release notes, incident handling, backup ownership and support rotation.
Acceptance: all release gates signed by accountable owner; release artifact is traceable to commit and checksums.

## 4. Priority order
1. WS-00 and WS-01: stabilize and remove unwanted AI scope.
2. WS-02 and WS-03: verified catalogue and secure administration.
3. WS-04 and WS-05: quotation and safe order/inventory lifecycle.
4. WS-07: manufacturing and print traceability.
5. WS-06: payment only after order lifecycle qualification.
6. WS-08 and WS-09: customer operations and reliability.
7. WS-10: commercial release.

## 5. KPI model
Track source-backed definitions:
- Qualified enquiry rate = qualified enquiries / total enquiries.
- Quote conversion = accepted quotes / issued quotes.
- Order conversion = confirmed orders / qualified enquiries.
- Gross margin per order = net revenue minus attributable materials, labor, outsourced process, shipping and fees.
- On-time delivery = orders delivered by promised date / delivered orders.
- Defect/rework rate = orders or units requiring rework / completed orders or units.
- Inventory accuracy = verified physical quantity vs recorded quantity.
- Support resolution time = resolved timestamp minus opened timestamp.
Do not publish targets until baseline data is measured and approved.

## 6. Financial and execution constraints
- Prioritize low-cost, self-hostable and open-source components where operationally supportable.
- Avoid paid infrastructure before demand and workload justify it.
- Do not build native Android packaging before validating whether PWA + Termux runtime meets actual use.
- Automate repetitive catalogue, quotation, production and reporting tasks only after the underlying data model is reliable.
- Prefer the smallest viable commercial workflow over a broad feature set.

## 7. Definition of commercial release
Commercial release requires verified catalogue, secure admin, traceable enquiry/quote/order, safe inventory transitions or explicit no-stock-request semantics, payment decision, production/print traceability, customer policies, tested backup/restore, secure deployment, bilingual real-device acceptance, operational ownership and signed release evidence.

## 8. Execution protocol
All work follows AGENTS.md. Each task must have an issue/work item, owner, dependencies, acceptance criteria, risk classification, branch, tests, evidence and closure decision. Use PASS/FAIL/NOT RUN/BLOCKED only. No PR merge, release or destructive branch cleanup without owner approval.

## 9. Parallel execution checkpoint — 2026-12-26

The following lanes may progress independently where file ownership and prerequisites do not overlap. They converge at the shared CI and PR evidence gate.

| Lane | Workstream | Current state | Next executable action | External dependency |
|---|---|---|---|---|
| ARC | Architecture and release governance | BLOCKED | Reconcile PR #34 with AI-free, single-host/local-first scope; preserve PR #28 as read-only catalogue audit until review | Owner approval for merge/release |
| BE | Backend and commerce integrity | BLOCKED | Define deployment profile and proxy topology before implementing trusted-client identity or admin sessions; retain payment fail-closed | Deployment/authentication decision |
| FE | Frontend and bilingual UX | NOT RUN | Add Playwright journeys and fix remaining image optimization warnings after baseline browser setup | Browser test dependency and CI execution |
| DATA | Catalogue and provenance | BLOCKED | Convert the ten Telegram references into verified product/variant records only after checking current price, stock and media rights | Commercial owner confirmation |
| SEC | Security | NOT RUN | Implement trusted-proxy enforcement and server-side RBAC only after topology and identity decisions | Trusted proxy, origin access policy and identity choice |
| REL | CI/CD and supply chain | BLOCKED | Generate a real lockfile with Node 22/npm, commit it, then prove npm ci; release job intentionally fails closed until then | Clean Node/npm execution environment |
| QA | Runtime verification | NOT RUN | Run CI on final PR head, Playwright flows, accessibility and Android RTL/LTR acceptance | CI run and physical-device access |
| OPS | Recovery and operations | BLOCKED | Execute real backup/restore on target Android and hosted runtime; set RPO/RTO from business impact | Target device and hosting environment |
| MFG | Manufacturing and print | NOT RUN | Model BOM, work order, routing, prepress, QC and subcontracting after quotation data model is approved | Real process/capacity inputs |

### Verified in this checkpoint
- AI runtime removal: PASS for active routes and runtime paths; scripts/check-ai-free.sh executed successfully against the repository checkout in CI run 218 on commit `ce8393b944ef8deac8fb927e884983377fc6f4ef`.
- Release workflow: feature branch trigger removed; package job restricted to main / v*; manual dispatch on other refs is skipped; release packaging requires npm ci.
- Vercel preview: commit 9b3b0ee55a96fdc34ef6ea460f78464e5e5b08d4 reached READY. GET smoke checks passed for Persian/English home, store, product detail and checkout. Removed Studio routes returned 404.
- CI run 218 (`51889149004`): PASS on commit `ce8393b944ef8deac8fb927e884983377fc6f4ef`; includes successful AI-free regression gate, SQLite backup/restore integration test, tests, typecheck, lint, npm audit and build.
- At this checkpoint, PR head `ce8393b944ef8deac8fb927e884983377fc6f4ef` has CI run 218 completed successfully and Vercel Preview READY. Follow-up documentation commits must be revalidated by CI.

### Iteration exit rule
Do not exit the execution loop merely because code changes are committed. A lane is complete only when its acceptance evidence is attached. If an external dependency prevents safe implementation, record BLOCKED with the exact dependency and continue independent lanes. Final release remains blocked while any release-critical High finding is open.


### Dependency reproducibility status
- CI run 218 passed, but dependency installation used the `npm install` fallback because `package-lock.json` is absent.
- REL-01 remains NOT RUN. Do not treat the CI result as deterministic dependency-install evidence.
- Release packaging invokes `npm ci`; with no committed lockfile, release packaging remains blocked by design.

### Commerce integrity lane — COM-01
- Scope: prevent idempotency-key collisions from silently reusing a prior order or cart request with a different payload.
- Implementation: deterministic SHA-256 fingerprint over normalized buyer/contact data and canonically ordered variant/quantity entries; persist on order/request records; reject mismatch and fail closed for legacy records without fingerprints.
- Migration: additive SQLite column migration; no destructive schema rewrite.
- Regression tests: same-payload retry, changed-payload rejection, inventory not decremented twice, cart request not duplicated, and legacy schema column migration.
- TDD evidence: CI run 227 produced the expected RED failure before implementation (`Missing expected exception` for changed-payload reuse).
- Verification: CI run 235 (`51890034202`) passed on code commit `12a45b6e98225eecf371f42b37c8c7cdb1c7f011`, including all regression tests, typecheck, lint, npm audit and production build. The prior-schema migration test passed.
- Remaining condition: run migration against a disposable copy of an actual pre-change database and record the result. Production migration remains blocked pending owner approval and deployment plan.


## Parallel execution snapshot — 2026-12-26

| Lane | Branch / PR | Latest evidence | State / residual dependency |
|---|---|---|---|
| Product runtime / AI-free | PR #35 | CI 272 PASS on latest docs-updated head; standard verify used npm ci; COM-01 code commit passed CI 235 | Active; keep Draft until latest CI and release blockers are reconciled |
| Commerce integrity | PR #35 | CI 235 PASS; COM-01 RED→GREEN; additive fingerprint migration and mismatch tests | PASS in CI; disposable pre-change DB migration drill still required |
| Security baseline | PR #36 | CI 266 PASS; Security analysis 35 PASS (CodeQL + dependency audit) | Partial; shared global rate-limit availability risk, trusted proxy, direct-origin blocking and CSP remain open |
| Identity / RBAC foundation | PR #37 | Latest head `c2ef622`; CI 271 PASS after correcting literal newline syntax | PASS for policy/session foundation only; OIDC callback, persistent role store, revocation, MFA and API-level guards remain unimplemented |
| Catalogue provenance | PR #28 | Prior CI 166 PASS; read-only audit proposal | Review/integration only; no automatic publication; owner must confirm price, stock and media rights |
| Online/native product architecture | PR #34 | Prior CI 186 PASS | BLOCKED by conflict with AI-free/local-first product direction; do not merge as-is |
| Dependency reproducibility | PR #35 / release workflow | package-lock.json committed; CI run 251 used npm ci and full verify passed | PASS on PR branch; release still awaits remaining product/security/operations gates |
| Browser/device QA | PR #35 | Preview GET smoke tests only; latest Vercel Preview blocked by build-rate limit | NOT RUN; Playwright and physical Android RTL/LTR tests remain |
| Backup/restore operations | PR #35 | Disposable SQLite restore test passed in CI | NOT RUN for actual Termux/hosted target; physical drill required |
| Payments | PR #35 | Payment routes remain disabled/fail-closed | BLOCKED pending signed callbacks, replay protection and reconciliation |

### Integration order
1. Keep PR #35 and PR #36 isolated while both are under review; compare shared paths before integration.
2. Resolve product architecture: retain AI-free/local-first; reject incompatible PR #34 scope unless a new owner-approved ADR changes the target.
3. Integrate the security changes selectively after confirming they do not reintroduce Studio runtime paths or weaken the release gate.
4. Review PR #37 identity/RBAC foundation after its CI is green; keep login disabled until OIDC callback, persistence, revocation, recovery/MFA and API resource guards are complete.
5. Integrate the read-only catalogue audit from PR #28 only after validating path/hash/media handling and preserving manual approval.
6. Confirm release packaging uses the committed lockfile with npm ci on eligible main/tag refs; retain the production release gate.
7. Run browser/device acceptance and the target-environment restore drill.
8. Keep payment disabled until provider callback and reconciliation evidence is complete.

No merge, production deployment, release, or destructive branch cleanup is part of this snapshot.


### REL-01 exit evidence
- `package-lock.json` is committed on the PR #35 branch (npm lockfileVersion 3, 363 package entries).
- GitHub Actions run 251 (`51890612908`) executed the normal `npm ci` path and passed tests, typecheck, lint, npm audit and production build.
- The lockfile candidate job also generated and validated a clean install before committing the file.
- REL-01 is PASS for this branch. Production release remains blocked by other high-severity findings.

- Latest PR #35 documentation head `eeea5cb6538fc012cade0aee5af957f28519d36e`: CI run 258 (`51890811850`) PASS. The main verify job used `npm ci`, then passed AI-free check, SQLite backup/restore test, unit tests, typecheck, lint, npm audit and production build. Lockfile-candidate job also passed without changing the already-committed lockfile.
- Latest security lane snapshot: PR #36 head `fd2eddf4c058327f1672ba3c1a6da5e60ae82c41`; CI run 255 and Security analysis run 32 PASS. Remaining deployment-specific risks remain open.

- Identity lane review note: PR #37 (`feat(identity): add scoped RBAC core and protected portal entry points`) is intentionally a foundation only. CI run 265 exposed literal backslash-n syntax in `lib/identity-access.test.mjs` and `lib/identity-access.mjs`; both were corrected on head `c2ef622`, and CI run 271 passed. Do not treat identity as production-ready until OIDC callback, persistent role bindings, revocation, logout, recovery/MFA and API resource guards are implemented and tested.

- Latest verification snapshot: PR #35 head `bd7991f5ebe3f730c286115c9b9d08a629d1ce21`, CI run 272 PASS with npm ci; PR #36 head `957c68601c97410afb62ea3f16bb204ce61d95b0`, CI 266 + Security analysis 35 PASS; PR #37 head `c2ef62271a57fcdf04fca508a679d9217605c476`, CI 271 PASS.
