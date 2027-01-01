# Engineering Acceleration and OSS Reuse Register

**Date:** 2027-01-02  
**Repository:** `metsam-mastem/Nematisport-`  
**Baseline:** `459d68b681e636211e4b232ed5abfb2fc94186dc` (after PR #183)  
**Implementation branch:** `main` contains the workflow changes via PR #173; this document is being refreshed on a new docs-only branch.

## 1. Objective

Reduce elapsed time from issue/requirement to verified merge by improving feedback latency, safe parallelism, reusable automation and bounded coding-agent execution. Preserve the existing application architecture, data model, migration safety and human approval gates.

This register distinguishes:
- **Adopted:** integrated into this repository.
- **Evaluate:** promising source project; no code imported and no production credentials granted.
- **Defer:** useful only after a prerequisite exists.
- **Reject:** duplicates an existing capability or adds unjustified operational risk.

## 2. Verified repository bottlenecks

1. `.github/workflows/ci.yml` runs backup, snapshot, migration preflight, unit tests, typecheck, lint, dependency audit, build, route integration, Docker build and container smoke test in one sequential job.
2. CI and Security used `cancel-in-progress: true` for all refs. Consecutive pushes to `main` could cancel the previous main-branch evidence. This behavior matches the observed cancelled post-merge runs for #164, #170 and #171.
3. PostgreSQL integration is already path-filtered and separate; preserve that isolation and its real disposable PostgreSQL service.
4. Dependabot already updates npm and GitHub Actions weekly. Adding Renovate in parallel would duplicate dependency PRs and create noise.
5. The repository has no coding-agent execution boundary or policy for sandboxed, parallel agent tasks. Do not grant a general-purpose agent repository write access or production secrets.

## 3. Adopted changes in main (PR #173)

### 3.1 Main-branch workflow evidence protection

Updated CI and Security concurrency:
- PR runs are grouped by PR number and can cancel superseded runs for that same PR.
- Non-main feature branch pushes can cancel older runs on that branch.
- `main` runs cannot cancel an in-progress main run.
- Release delivery already has `cancel-in-progress: false`; keep it that way.

Expected effect: reduce wasted PR minutes without losing evidence for successive main commits. This does not itself make tests faster; it prevents avoidable cancellations and reruns.

### 3.2 zizmor GitHub Actions static analysis

Added `.github/workflows/zizmor.yml` using the official `zizmorcore/zizmor-action`, pinned to immutable commit `bd12b495c90993a4301c73398142281a61499af3` (v0.9.0). The workflow uses least-privilege read-only repository permissions, disables Advanced Security upload mode, and emits workflow audit feedback through the action's non-GHAS mode.

**Important:** a successful zizmor workflow is not proof that there are no findings. Findings must be reviewed and resolved; branch-protection policy is a separate control. The scanner engine is pinned to `1.33.0` independently of the action commit, and PR annotations are enabled.

### 3.3 First audit and corrective changes

The first exact-head zizmor run inspected all seven workflow files plus Dependabot and reported 38 findings in total (28 suppressed by the regular persona; 10 actionable findings were emitted: 1 high, 2 medium and 7 low). The surfaced findings were:

- **High — `cache-poisoning`:** the Release workflow's `setup-node` package-manager cache was enabled on a workflow that publishes runtime artifacts. Corrected by setting `package-manager-cache: false` in that release job.
- **Medium — `dependabot-cooldown` (2):** npm and GitHub Actions update schedules had no explicit cooldown. Added `cooldown.default-days: 7` to both ecosystems.
- **Low — `artipacked` (7):** checkout credentials persisted in CI, PostgreSQL, Release, Security and Telegram workflows. Added `persist-credentials: false` to all checkout steps. Telegram's later push now configures Git authentication explicitly in the single step that needs it via `gh auth setup-git`.

The corrective changes were merged through PR #173. Its exact-head `zizmor workflow audit`, `Security analysis`, `Dependency advisory audit`, PostgreSQL integration and main CI checks passed. The post-merge runs on main also completed successfully. Do not infer that a successful scan means zero findings unless the audit output is reviewed.

## 4. OSS source register

| Project | Source | License / provenance | Relevance | Decision |
|---|---|---|---|---|
| zizmor | https://github.com/zizmorcore/zizmor | MIT; official action separately pinned by commit SHA | Detects GitHub Actions template injection, credential leakage, excessive permissions and unsafe references | **ADOPTED** via workflow |
| OpenHands Agent Canvas | https://github.com/OpenHands/OpenHands | MIT upstream; pin release and audit dependencies before packaging | Self-hosted developer control plane; supports local, Docker, VM and remote agent backends, automation triggers and ACP-compatible agents | **EVALUATE** as optional operator interface; never run untrusted agent code on the control-plane host |
| OpenHands Software Agent SDK | https://github.com/OpenHands/software-agent-sdk | MIT upstream; pin SDK and transitive dependencies before adoption | Python/TypeScript/REST APIs, Agent Server, conversations, tools, event stream and ephemeral Docker/Kubernetes workspaces | **EVALUATE** as execution adapter; preferred pilot candidate |
| LangChain Open-SWE / Robin | https://github.com/langchain-ai/open-swe | MIT for Robin repository code; `vendor/` is not covered by that license; verify all vendored dependencies | Asynchronous issue-to-PR workflow, subagents, persistent per-thread sandboxes, PR review and CI monitoring | **EVALUATE** for patterns only; self-hosting as-is depends on Managed Deep Agents and has active-development caveats |
| OpenSSF Scorecard Action | https://github.com/ossf/scorecard-action | Official OpenSSF action; pin immutable commit SHA; v2 publishing requires job-scoped `id-token: write` | Continuous repository supply-chain posture checks | **NEXT**; use non-publishing mode first, isolate any OIDC publishing job and follow official workflow restrictions |
| actionlint | https://github.com/rhysd/actionlint | MIT; v1.7.12 release notes dated 2026-03-30; pin binary/action by digest or commit | Fast syntax and semantic linting for workflow YAML | **NEXT**; verify compatibility with newer `cache-mode` keys (v1.7.12 does not recognize it) |
| Dependabot | https://github.com/dependabot | GitHub-native; current repository configuration already active | npm and Actions dependency updates | **KEEP**; do not add Renovate concurrently |
| Playwright | https://github.com/microsoft/playwright | Verify current package license/version before adoption | Browser E2E for checkout, admin, RTL/LTR and critical customer journeys | **DEFER** until critical journeys and stable test fixtures are defined |

### 4.1 Agent execution design

If OpenHands or Open-SWE is adopted, keep the agent outside the production runtime and use this boundary:

1. Issue intake creates a structured task with scope, allowed paths, acceptance tests and risk class.
2. A disposable container/VM receives a read-only source snapshot and a task-scoped branch.
3. Independent agents may investigate or write tests in parallel only when file ownership does not overlap.
4. A single implementation worker owns each conflicting file set.
5. CI runs in GitHub Actions; the agent cannot self-assert PASS.
6. A separate reviewer checks the diff, test evidence, secrets, dependency changes and migration impact.
7. The agent may open a PR but cannot merge, deploy, change DNS, access production data or activate payments.
8. All tool calls, commits, model/backend, cost, duration and evidence references are recorded.

Do not deploy an always-on agent with unrestricted repository tokens. Use short-lived GitHub App installation tokens scoped to one repository and minimum permissions, ephemeral workspaces, outbound network restrictions and explicit budget limits.

## 5. Target execution pipeline

```text
Issue / Requirement
       |
       v
Scope + Acceptance Contract
       |
       +----> Repo / OSS Discovery
       |
       v
Task Graph + File Ownership
       |
       +----> Parallel Investigation
       +----> Parallel Test Design
       |
       v
Single Writer per Conflicting File Set
       |
       v
Fast Checks (unit / lint / typecheck / workflow audit)
       |
       +----> PostgreSQL Integration (path-gated)
       +----> Build + Container Smoke
       |
       v
Security + Diff Review
       |
       v
Evidence-backed Pull Request
       |
       v
Human-controlled Merge / Release
```

## 6. Next implementation sequence

1. Verify the corrected concurrency behavior and rerun zizmor on this branch; inspect every remaining finding.
2. Split the current sequential CI job into independent jobs only after recording baseline timings; preserve the required check names or update branch protection deliberately.
3. Add actionlint and OpenSSF Scorecard after pinning exact upstream commits and reviewing findings.
4. Add a task manifest schema: `task_id`, requirement, scope, allowed paths, dependencies, acceptance tests, risk class, budget and evidence refs. **Draft artifacts now added on PR #179:** `schemas/engineering-task.schema.json` and `docs/engineering/examples/NS-0001.json`; validation remains pending in CI.
5. Add a GitHub App-backed dispatcher with read-only discovery and PR-only write permissions.
6. Pilot one low-risk task (documentation or isolated test addition) in an ephemeral worker before allowing code changes.
7. Add Playwright only for agreed critical user journeys; avoid broad flaky E2E suites.
8. Keep dependency updates on Dependabot unless a measured need justifies replacing it with Renovate.

## 7. Acceptance criteria

- [ ] Main-branch CI and Security runs are not cancelled by subsequent main pushes.
- [ ] Superseded PR runs can still be cancelled.
- [ ] zizmor executes against pull requests and main.
- [ ] zizmor findings are reviewed; a green workflow is not treated as zero findings.
- [ ] No external coding agent receives production secrets or unrestricted merge/deploy permission.
- [ ] Agent tasks are isolated, bounded by paths and acceptance tests, and produce auditable PRs.
- [ ] Runtime and CI speed improvements are measured against a recorded baseline.

## 8. Verification status

- Repository inspection: **PASS** — current workflows, package scripts, Dependabot and main ref inspected.
- First zizmor run: **FAIL** — 1 high, 2 medium and 7 low actionable findings; exact categories and corrective edits recorded above.
- Corrective workflow edits: **NOT RUN** — awaiting exact-head rerun.
- Final zizmor disposition: **NOT RUN** — do not claim clean until the new run and annotations are inspected.
- Agent orchestration: **DEFERRED** — no worker service or credentials provisioned.
- Production deployment or data changes: **NOT PERFORMED**.


## 9. Post-merge verification update (2027-01-02)

PR #173 merged as `d7ad1c3015fe754f6aa1181f1c72ff0817909f9a`. Its exact-head checks were all successful: main CI, PostgreSQL integration, CodeQL, dependency advisory audit, zizmor workflow audit and release delivery. PR #175 subsequently merged as `4591aeea69c5d6b4fa38f4801e5caa02887aeac1`, refreshing the fast-track plan and dependency graph. PR #176 merged the Roboto 6.0.0 dependency update as `3dae5e0cb9635fb6dce079dc08b13e2e677c6f08`; its exact-head CI, CodeQL, dependency audit and zizmor checks passed. Post-merge CI, Security, supply-chain analysis and Release Delivery for #175 were started; final conclusions must be refreshed from GitHub before declaring their post-merge status.

## 10. Updated source findings and adoption constraints

### OpenHands Software Agent SDK

The current SDK provides Python, TypeScript and REST interfaces. The Agent Server owns execution of conversations, tools, workspaces and event delivery; the TypeScript client consumes the OpenAPI contract; Agent Canvas provides the operator UI; the separate automation layer owns scheduling, webhooks, run history and dispatch. Keep these responsibilities separate rather than embedding all behavior into the Nematisport Next.js runtime.

The SDK supports ephemeral workspaces. Its Kubernetes AgentSandbox integration documents warm pools with sub-second sandbox claim/start behavior and gVisor/Kata runtime-class isolation options. This is a promising route to reduce cold-start latency, but requires a Kubernetes control plane and is not an immediate low-cost deployment choice. Start with one disposable Docker worker; evaluate Kubernetes only after task volume and measured startup latency justify it.

Sources: https://github.com/OpenHands/software-agent-sdk and https://github.com/OpenHands/software-agent-sdk/tree/main/openhands-workspace/openhands/workspace/agent_sandbox.

### Open-SWE / Robin

Robin demonstrates issue-to-PR orchestration, context hydration, subagents, isolated per-thread sandboxes, PR review and CI babysitting. However, the upstream README describes it as under active development and says self-hosting as-is requires Managed Deep Agents. The repository MIT license does not extend to its `vendor/` directory. Reuse architectural patterns first; do not vendor or deploy blindly.

Source: https://github.com/langchain-ai/open-swe.

### actionlint and OpenSSF Scorecard

The upstream Scorecard Action documents a v2 OIDC requirement for publishing results, strict job restrictions, immutable action SHA pinning and the recommendation to isolate the Scorecard job. Do not grant `id-token: write` to the entire workflow. Its documentation also notes that actionlint v1.7.12 and earlier do not recognize GitHub Actions' newer `cache-mode` key; choose a compatible linter version or narrowly suppress only that known schema warning.

Sources: https://github.com/ossf/scorecard-action and https://github.com/rhysd/actionlint.

## 11. Updated PR reconciliation evidence

- #158: 16 commits ahead / 11 behind current main at the last comparison. Its old versions of `lib/local-db.mjs`, `scripts/migration-preflight.py`, `scripts/test-postgres-schema.mjs`, `lib/local-db.test.mjs` and the PostgreSQL workflow are not safe to copy over main. Current main's money-schema initialization, streaming preflight, currency/minor-unit assertions, current index inventory and `persist-credentials: false` must be preserved. Reconcile catalogue additions into current files.
- #165: 18 ahead / 7 behind; persistence/migration files overlap. Retain the artwork vault contract but reconcile against current monetary schema and streaming preflight. Do not activate upload routes merely by merging metadata/quarantine contracts.
- #141: 19 ahead / 16 behind; #140 is merged but the importer branch still predates current preflight safeguards. Preserve test-only, loopback and empty-target guards; no production migration is authorized.
- #160 and #161 remain stacked on #158; do not merge until parent reconciliation and exact-head checks complete.

## 12. Revised execution priorities

1. Refresh and record the final post-merge checks for #175.
2. Reconcile #158 against current main without replacing monetary schema and streaming migration protections; add a batched decision-list query to avoid one database round trip per catalogue item if profiling confirms the current page fan-out.
3. Rebase/reconstruct #160 and #161 in dependency order, preserving the human approval gate and proving the import queue cannot auto-publish price, stock or media.
4. Reconcile #165 independently, then prove private storage isolation, traversal/symlink/overwrite defenses, scanning and DB+asset backup/restore before enabling uploads.
5. Reconcile #141 only after reviewing #140 and proving destructive-target refusal, snapshot immutability, row/FK/financial reconciliation and sequence handling.
6. Pilot OpenHands SDK on a documentation-only or isolated-test task in a disposable Docker workspace with no production secrets, no merge/deploy permission and explicit budgets.
7. Measure baseline and new CI stage durations before splitting the sequential CI workflow; optimize based on measured critical path, not assumed parallelism.
8. Add actionlint and Scorecard only after immutable pinning and compatible configuration review.

## 13. Current verification status

- PR #173 exact-head workflow checks: **PASS**.
- PR #173 merge: **PASS**.
- PR #175 exact-head checks: **PASS**.
- PR #175 merge: **PASS**.
- PR #175 post-merge CI, Security, supply-chain analysis and Release Delivery: **PASS**.
- PR #176 Roboto 6.0.0 update: **MERGED**; exact-head CI, PostgreSQL runtime, CodeQL, dependency audit and zizmor: **PASS**.
- PR #181 prebuilt Docker packaging and task manifest: **MERGED**; exact-head and post-merge CI, CodeQL, dependency audit, zizmor, Security and Release Delivery: **PASS**.
- PR #182 production-readiness and CI benchmark documentation: **MERGED**; exact-head and post-merge CI, CodeQL, dependency audit, zizmor, Security and Release Delivery: **PASS**.
- PR #183 Fontsource variable font 6.0.0 and zizmor-action v0.9.2 updates: **MERGED**; exact-head CI, PostgreSQL runtime, CodeQL, dependency audit and zizmor: **PASS**. Post-merge CI, PostgreSQL, Security and Release Delivery were running at the last inspection; post-merge supply-chain analysis: **PASS**.
- OpenHands SDK execution in this repository: **NOT RUN**.
- Open-SWE deployment: **NOT RUN**.
- actionlint / Scorecard integration: **NOT RUN**.
- Catalogue, artwork and migration PR reconciliation: **BLOCKED** pending safe current-main reconstruction and exact-head checks.
- Production deployment, live migration, payment activation: **NOT PERFORMED**.


## 14. Task manifest contract draft

PR #181 merged a JSON Schema at `schemas/engineering-task.schema.json` and an example at `docs/engineering/examples/NS-0001.json`. The contract captures explicit scope, excluded work, dependency IDs, allowed paths, single-writer file ownership, acceptance criteria, risk class, time/tool/cost budgets, execution mode and evidence references. It explicitly fixes merge, deployment, production-data and secret access to `false`, and caps parallel writers at one. This is a schema/example contract only; no agent dispatcher or runtime enforcement exists yet. The JSON files were parsed and inspected during PR verification, but a full JSON Schema validator and negative-case suite remain future work.


## 15. CI build artifact reuse implementation

The existing CI verify job builds Next.js on the runner and then the default Docker build repeats both `npm ci` and `npm run build` inside the image. In the inspected run, the runner-side Next.js build took approximately 35 seconds before Docker packaging began. The merged acceleration change in PR #181 adds a `prebuilt-runner` Dockerfile target that packages the already-built standalone artifact through a BuildKit named context, while leaving the default `runner` stage self-contained for normal local/self-hosted builds. CI verifies `.next/standalone/server.js` and `.next/static`, then packages those exact artifacts with `docker buildx build --load --build-context prebuilt=.next --target prebuilt-runner`. This removes the second dependency install and second Next.js build from CI; the measured improvement is recorded below. The Docker smoke test remains mandatory.


### CI feedback correction

The first exact-head CI run for the prebuilt target failed at Dockerfile parsing because generated `ENV` continuation lines contained doubled backslashes. This was corrected by using separate `ENV` instructions. The corrected exact head passed Docker packaging and the container smoke test.


### Measured CI result — PR #181

Comparison of two GitHub-hosted CI verify runs:

| Stage | Baseline run | Optimized run | Delta |
|---|---:|---:|---:|
| Runner-side Next.js build | 35 s | 32 s | 3 s faster |
| Docker image build | 67 s | 9 s | 58 s saved; 86.6% shorter |
| Container smoke test | 3 s | 3 s | unchanged |
| Total verify job | 140 s | 75 s | 65 s saved; 46.4% shorter |

Baseline run: `53208025018`. Optimized exact-head run: `53208771104`. The two runs are separate hosted-runner executions, so this is an observed comparison rather than a controlled benchmark. The Docker packaging stage now consumes the already-built standalone artifact; the default self-contained Docker build remains intact for local/self-hosted use.

## 16. Repository state after PR #181

- Main baseline: `18357f994238e07ecd8756534970feb435b25f4e`.
- PR #181 merged with exact-head and post-merge CI, CodeQL, dependency audit, zizmor, Security and Release Delivery all passing.
- PR #182 merged with exact-head and post-merge CI, CodeQL, dependency audit, zizmor, Security and Release Delivery all passing.
- PR #183 merged with exact-head CI, PostgreSQL runtime, CodeQL, dependency audit and zizmor passing; post-merge CI, PostgreSQL, Security and Release Delivery were in progress at last inspection, while supply-chain analysis passed.
- PR #163, #179 and #180 were closed as superseded documentation/implementation branches. Their useful content was carried into merged PR #175 and #181.
- PR #158 remains open and diverged; #160 and #161 remain stacked on it. PR #165 and #141 remain open and require current-main reconstruction.
- OpenHands SDK, Open-SWE/Robin, actionlint and Scorecard remain evaluated/documented; no agent runtime, external credentials or Scorecard workflow has been deployed.


## 17. Commerce workflow OSS reuse findings

A separate current register was added at `docs/engineering/COMMERCE-WORKFLOW-REUSE-REGISTER-2027-01-02.md`. It records the Medusa workflow-engine architecture patterns (durable checkpoints, ownership leases, retries, compensation, transactional outbox and workflow versioning), selective reuse boundaries for Medusa/Payload/Saleor/Vercel Commerce, and the current Playwright decision. No external commerce runtime was copied. The refreshed storefront gate checklist is `docs/STOREFRONT-COMPLETION-CHECKLIST-2027-01-02.md`; it assigns 35% verified foundation while retaining NOT PRODUCTION READY status.
