# Engineering Acceleration and OSS Reuse Register

**Date:** 2027-01-02  
**Repository:** `metsam-mastem/Nematisport-`  
**Baseline:** `8e624762da03c55ee3e53775738b860d2d58b81f`  
**Implementation branch:** `chore/engineering-acceleration-oss-2027-01-02`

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

## 3. Adopted changes in this branch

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

These are source-level corrections, not yet verified fixes. The updated exact head must pass a new zizmor run before any finding can be marked resolved. Do not blanket-suppress the scanner or downgrade severity to obtain a green check.

## 4. OSS source register

| Project | Source | License / provenance | Relevance | Decision |
|---|---|---|---|---|
| zizmor | https://github.com/zizmorcore/zizmor | MIT; official action separately pinned by commit SHA | Detects GitHub Actions template injection, credential leakage, excessive permissions and unsafe references | **ADOPTED** via workflow |
| OpenHands Agent Canvas | https://github.com/OpenHands/OpenHands | Public upstream; verify exact license and version before packaging | Self-hosted control plane for coding agents, automations, backends and event-driven work | **EVALUATE** as optional operator interface |
| OpenHands Software Agent SDK | https://github.com/OpenHands/software-agent-sdk | Verify exact license and dependency policy at adoption time | Ephemeral workspaces, agent server, tools, event model and API for bounded code tasks | **EVALUATE** as execution adapter |
| LangChain Open-SWE / Robin | https://github.com/langchain-ai/open-swe | Verify exact license and dependency policy at adoption time | Asynchronous issue-to-PR workflow: investigate, implement, validate, review and monitor CI | **EVALUATE** for task orchestration patterns |
| OpenSSF Scorecard Action | https://github.com/ossf/scorecard-action | Official OpenSSF action; check current license and pin SHA at integration | Continuous repository supply-chain posture checks | **NEXT** after workflow audit baseline |
| actionlint | https://github.com/rhysd/actionlint | Verify current release/license before vendoring | Fast syntax and semantic linting for workflow YAML | **NEXT**; can run locally and in CI |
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
4. Add a task manifest schema: `task_id`, requirement, scope, allowed paths, dependencies, acceptance tests, risk class, budget and evidence refs.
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
