# Production Readiness Snapshot — Nematisport

**Snapshot date:** 2027-01-02  
**Repository:** https://github.com/metsam-mastem/Nematisport-  
**Target branch:** `main`  
**Release state:** NOT PRODUCTION READY  
**Control rule:** PASS requires evidence for the exact commit and acceptance scope. A merged PR or successful build does not prove live production readiness.

## 1. Repository changes completed in this execution

| PR | Scope | Result | Commit |
|---|---|---|---|
| #153 | Commercial operations, quotation lifecycle, RBAC and monetary normalization | MERGED | `95f2847ddcccc61207c99048067d2a24390051dc` |
| #164 | Structured print-job intake and prepress readiness contract | MERGED | `c17f2c721e8fcdfe2a5c37e248b55e427ea8c3d7` |
| #170 | Self-hosted Linux server as primary production topology | MERGED | `e9536ac79b0d5b5973fdaf38fbd7c5a2800901a0` |
| #171 | Caddy reverse-proxy and scheduled host-side SQLite backup templates | MERGED | `6808827934a87f8f321d87119f9db7b7ad3c24fb` |
| #173 | CI/security workflow hardening and zizmor audit | MERGED | `d7ad1c3015fe754f6aa1181f1c72ff0817909f9a` |
| #175 | Fast-track implementation plan and OSS roadmap refresh | MERGED | `4591aeea69c5d6b4fa38f4801e5caa02887aeac1` |
| #176 | Roboto 6.0.0 dependency update | MERGED | `3dae5e0cb9635fb6dce079dc08b13e2e677c6f08` |
| #181 | CI prebuilt Docker artifact reuse and bounded engineering task schema | MERGED | `18357f994238e07ecd8756534970feb435b25f4e` |

### Post-merge verification

- PR #153 merge commit: CI PASS, PostgreSQL integration PASS, Security analysis PASS, Release delivery PASS.
- PR #164 exact-head CI and Security checks passed before merge. Post-merge CI/Security runs were cancelled after subsequent main updates; Release delivery was still running at last inspection. Do not treat cancelled runs as PASS.
- PR #170 exact-head CI and Security checks passed before merge. Post-merge CI and CodeQL were still running at last inspection.
- PR #171 exact-head CI and Security checks passed before merge. Its merge was accepted after GitHub reported the branch mergeable. Post-merge workflow evidence is not yet confirmed.
- PR #173 exact-head CI, PostgreSQL, CodeQL, dependency audit and zizmor passed.
- PR #175 post-merge CI, Security, supply-chain analysis and Release Delivery passed.
- PR #176 exact-head CI, PostgreSQL runtime, CodeQL, dependency audit and zizmor passed.
- PR #181 exact-head CI, CodeQL, dependency audit and zizmor passed. Its post-merge CI, Security, supply-chain analysis and Release Delivery all passed.
- PR #181 measured CI verify duration fell from 140 s to 75 s in the compared runs; Docker packaging fell from 67 s to 9 s. This is an observed two-run comparison, not a controlled benchmark.
- The Vercel deployment quota was previously exhausted. No current production deployment or fresh preview is asserted.

## 2. Open implementation branches and integration constraints

| PR | Scope | Current state | Next action |
|---|---|---|---|
| #158 | Durable catalogue decision ledger | OPEN; checks passed; branch diverged from main; mergeable=false | Rebase/reconcile against current main, rerun exact-head checks |
| #160 | Catalogue import queue contract | OPEN; stacked on #158 | Integrate after #158 |
| #161 | Persistent import queue and protected admin APIs | OPEN; stacked on #160 | Integrate after #160 |
| #165 | Artwork Vault metadata/quarantine contract | OPEN; branch diverged; old-head checks insufficient | Reconcile overlapping persistence/migration files, rerun checks |
| #141 | PostgreSQL rehearsal importer | OPEN; PR #140 merged; branch diverged from current main | Reconstruct against current migration preflight; preserve test-only/loopback/empty-target safety |
| #163 | Fast-track and OSS reuse documentation | CLOSED; superseded by #175 | No further action |

No branch with a known divergence/conflict was force-merged. No destructive overwrite or force ref update was performed.

## 3. Verified release blockers

### Security and identity
- SEC-02 / issue #83: trusted ingress, direct-origin isolation and distributed per-client rate limiting are not verified. Current fixed single-instance limiter is a temporary coarse fallback.
- SEC-03: protected route integration exists, but live OIDC staging, MFA/step-up, replay-resistant recovery and Android-native authentication remain incomplete.

### Persistence and data
- PostgreSQL runtime and schema integration have passed in ephemeral CI.
- Live provider selection/provisioning, production credentials, SQLite snapshot inventory/import and customer/admin repository cutover remain NOT RUN.
- Monetary normalization is additive; full normalized read/write cutover and exact quote-line allocation are not complete. Quotation-to-order conversion remains disabled.

### Catalogue, artwork and print production
- Catalogue import and approval must remain gated; imported source payloads must not automatically create/publish products or change price/stock.
- Artwork upload/download/preview is not enabled. Private persistent storage, scanning, normalization, human review and DB+asset backup are not qualified.
- Print intake and prepress readiness are implemented as a contract; they do not represent production approval, manufacturing execution, QC or dispatch.

### Operations, recovery and legal
- Server provisioning, DNS, production deployment and host hardening are NOT RUN.
- Off-host encrypted backups and isolated restore drill are NOT RUN (issue #172).
- Private artwork storage qualification remains open (issue #166).
- Payment provider sandbox callbacks/reconciliation are not qualified; live payment remains disabled.
- Browser E2E, RTL/LTR device acceptance, legal/privacy/returns/shipping approval and operational monitoring remain NOT RUN.

## 4. Fastest safe execution sequence

1. **Stabilize main:** finish post-merge CI, Security, PostgreSQL and Release delivery checks for current main.
2. **Resolve integration graph:** reconcile #158, then integrate #160 and #161; independently reconcile #165.
3. **Complete catalogue control:** require provenance, four-stage human approval evidence, revision control and immutable decision history before any publish operation.
4. **Complete commercial money contract:** normalized integer minor-unit reads/writes, currency consistency, exact line-level discount/tax allocation, immutable price snapshots and idempotent quote-to-order conversion tests.
5. **Qualify print/artwork operations:** private file storage, signature/size checks, quarantine, malware scanning, normalization, human proof approval, print routing, QC and traceability.
6. **Provision staging:** owner-controlled Linux host, trusted ingress, origin isolation, TLS, OIDC/MFA, shared rate limiting, PostgreSQL provider and monitoring.
7. **Rehearse migration and recovery:** immutable SQLite snapshot, checksum manifest, rehearsal importer, row/FK/financial reconciliation, encrypted off-host backup and timed restore drill.
8. **Run acceptance:** Playwright critical journeys, mobile/desktop Persian RTL and English LTR, accessibility, load/concurrency, authorization, security and recovery tests.
9. **Release candidate:** approve legal/commercial settings, payment sandbox evidence, rollback plan, RPO/RTO, operator runbooks and owner sign-off.
10. **Production cutover:** separate explicit authorization for live migration, DNS, deployment and payment activation.

## 5. Release decision

**Current decision: BLOCKED — NOT PRODUCTION READY.**

The project has substantial implemented functionality and green automated checks, but those checks validate code and ephemeral test infrastructure. They do not prove trusted public ingress, live identity, durable production persistence, real-data migration, payment reconciliation, artwork safety, disaster recovery or business/legal acceptance.

No production server was provisioned, no production data was migrated, no external payment was activated, and no production DNS/deployment change was performed in this execution.


## 6. Engineering acceleration update (2027-01-02)

PR #181 merged a CI Docker packaging fast path. CI now packages the verified Next.js standalone output instead of reinstalling dependencies and rebuilding the application inside the Docker build. The default self-contained Docker build path remains available for normal local/self-hosted deployment. In the compared GitHub Actions runs, the Docker image build decreased from 67 seconds to 9 seconds and the full verify job from 140 seconds to 75 seconds. This is an observed comparison, not a statistically controlled benchmark.

The same PR added a JSON Schema and example for bounded engineering tasks, with explicit file ownership, allowed paths, acceptance criteria, risk class, budgets, evidence references, one writer and denied merge/deploy/production-data/secret access. This is a contract artifact only; no autonomous agent runtime has been provisioned.

The OSS evaluation register now covers OpenHands SDK/AgentSandbox, Open-SWE/Robin, actionlint and OpenSSF Scorecard. These are evaluated sources, not yet deployed components. Production readiness remains blocked by live ingress, identity, persistence, migration, backup/restore, artwork storage, payment and operational acceptance gates.
