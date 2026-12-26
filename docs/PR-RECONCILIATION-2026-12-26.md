# PR Reconciliation — 2026-12-26

**Scope:** Read-only comparison of PR #34, #35 and #36.  
**Prepared on:** `security/defense-in-depth-2026-12-26`  
**Decision status:** No product decision or merge authorization inferred.  
**Rule:** This report does not modify PR #34 or #35 branches.

## 1. Executive decision

PR #34 and PR #35 are not two independent improvements that can safely be merged in either order. They encode materially different product/runtime strategies:

- **#34:** hosted online commerce, authoritative hosted relational database (PostgreSQL target), responsive web client plus a future native Kotlin/Compose Android client. The current SQLite/local-runtime assumptions are treated as legacy migration work. AI is described as optional and server-mediated.
- **#35:** deliberately AI-free, local-first runtime, Next.js/PWA on Android through Termux + Debian proot, with SQLite as the local authoritative store. Hosted backend and native Android are not delivered by this approach; the PWA remains dependent on the local server process.

These strategies can coexist only if the product owner explicitly approves two distinct deployment profiles and defines their data ownership, synchronization, identity, security and support boundaries. Otherwise, choose one canonical product baseline before merging.

**Recommendation:** do not merge #34 and #35 together yet. Hold both proposals for an explicit architecture decision. PR #36 can remain an isolated security baseline, but its final integration must be tested against whichever product/runtime baseline is selected.

## 2. Live evidence snapshot

| PR | Head | State | Latest observed CI |
|---|---|---|---|
| #34 | `16f52472bbd74a9240fbb37c5d31e31fdd0ff41d` | Open, unmerged | Run 186 passed on this head |
| #35 | `96e764162b9baf94c936a66632a502bb485b017e` | Open Draft, unmerged | Run 273 passed on this head |
| #36 | `29895231b5ba17c2b0ed744a994ce182bbd4ce6b` | Open Draft, unmerged | CI run 51965661593 passed; Security run 51965661562 passed |

PR #36's latest CI included dependency installation, dependency advisory reporting, SQLite backup/restore test, unit tests, typecheck, lint, high-severity npm audit and production build. Its Security run completed both CodeQL and dependency advisory audit successfully. These are repository CI results, not production deployment evidence.

## 3. Fourteen shared paths — actual change semantics

| Path | #34 change | #35 change | Reconciliation |
|---|---|---|---|
| `.github/workflows/ci.yml` | Removes the local SQLite backup/restore test step | Adds AI-free runtime check, backup/restore test, and lockfile candidate writer | Preserve security SHA pins and least privilege from #36; keep backup/restore coverage if SQLite remains; AI-free check only if no-AI decision is approved; remove branch-mutating lockfile job in favor of reviewed artifact/manual commit |
| `.github/workflows/release-delivery.yml` | Recasts release workflow as general release evidence; source + SBOM; no local ARM runtime package | Retains local ARM64 runtime package, SBOM, source, manifest; removes feature-branch trigger and adds main/tag job guard | Choose one delivery model. Keep a job-level ref guard, split read-only verification from write-enabled publishing, scope `contents: write` only to release publication |
| `README.md` | Defines online web + native Android product and shared hosted backend | Defines local-first PWA/Termux + SQLite and no AI runtime | Must be rewritten from the approved canonical architecture; do not combine contradictory claims |
| `docs/LOCAL-FIRST-ANDROID.md` | Removes file | Retains and updates local Termux/PWA documentation, removes AI runtime details | Retain only if local-first Termux is an approved supported deployment profile; otherwise archive as legacy/migration evidence |
| `docs/OPS-BACKUP-RESTORE.md` | Removes local SQLite operations guide | Retains local SQLite backup/restore guide | Keep only for SQLite profile; hosted PostgreSQL requires separate backup/PITR/restore runbooks and drills |
| `docs/PROJECT-ROADMAP.md` | Roadmap to hosted PostgreSQL, online APIs, native Android, optional AI | AI-free local-first roadmap with PWA, SQLite, commerce and operations phases | Replace with one canonical roadmap and explicit accepted/rejected decisions |
| `docs/SECURITY-AUDIT-2026-12-25.md` | Reframes audit as historical legacy snapshot and target-online gates | Updates audit to current source baseline and AI-removal boundary | Preserve chronology: immutable historical snapshot plus a new current audit; do not overwrite historical evidence |
| `docs/ai-studio.md` | Removes file | Removes file | Consistent removal; ensure references, routes, environment variables, tests and cache entries are also removed if AI-free decision accepted |
| `scripts/termux/README.md` | Removes Termux instructions | Retains local app installation/build/start instructions and states no AI runtime | Keep only for supported local profile; verify all referenced scripts exist in final tree |
| `scripts/termux/build-local-app.sh` | Removes file | Retains app build and ARM64 runtime packaging; removes AI env vars | Local deployment only; ensure artifact path/name matches installer and release workflow |
| `scripts/termux/install-local-ai.sh` | Removes file | Removes file | Consistent with AI-free runtime |
| `scripts/termux/start-local-ai.sh` | Removes file | Removes file | Consistent with AI-free runtime |
| `scripts/termux/start-local-app.sh` | Removes file | Retains local dev server start; removes AI env vars | Local profile only; verify prerequisites and script references |
| `scripts/termux/start-local-production.sh` | Removes file | Retains production server start from ARM64 standalone runtime | Local profile only; ensure artifact contract and data path are tested |

### Important status detail

For the local-first docs/scripts, GitHub's PR file API reports them as **removed by #34** and **retained/modified by #35**. The content endpoint consequently returns 404 on #34's head for those paths. This is a genuine delete-versus-retain conflict, not a harmless documentation wording difference.

## 4. Architecture decision register

| Decision | #34 direction | #35 direction | Required owner decision |
|---|---|---|---|
| Product runtime | Hosted online service | Local-first single-device runtime | One canonical profile or two explicitly governed profiles |
| Data authority | Hosted PostgreSQL target | Local SQLite | Define authoritative store, migrations and sync/conflict model |
| Android delivery | Native Kotlin/Compose app planned | Installable PWA served by Termux/proot | Native app, PWA, or separately scoped both |
| Network dependency | Online backend | Offline/local operation after setup | Define supported offline journeys and consistency guarantees |
| AI | Optional, server-mediated, non-core | Explicitly out of scope | Confirm AI-free product policy or optional future extension |
| Operations | Hosted deployment, managed storage and backups | Device-level SQLite, local runtime and manual backup | Separate runbooks, recovery objectives and operational owner |
| Identity | Shared web/Android identity and backend authorization | Local runtime; no evidence of complete hosted identity | Identity provider, session model, role matrix and cross-device account model |
| Scale | Multi-user online target | Single-host SQLite profile | Do not scale multiple app instances against one SQLite file |

## 5. CI and release workflow security findings

### 5.1 CI workflow

#35 adds a `lockfile-candidate` job that:
- grants `contents: write`;
- checks out the PR head branch;
- generates `package-lock.json`;
- performs a clean `npm ci` check;
- uploads the candidate artifact;
- commits and pushes the generated lockfile back to the PR branch.

The job is restricted to the same repository and the named PR branch, and lifecycle scripts are disabled during lockfile generation/install. This is safer than an unrestricted write job, but it still gives workflow automation authority to mutate a contributor branch.

**Preferred integration:** retain the tested lockfile candidate as an artifact, review it, and commit it through an explicitly approved change. Then make the final combined tree use `npm ci`. Do not hand-author a lockfile.

### 5.2 Release workflow

#34's release workflow has a workflow-dispatch trigger and top-level `contents: write`, but no job-level ref guard. Its evidence workflow does not package the local ARM runtime.

#35 adds a main/tag job guard and packages a Linux ARM64 standalone runtime for Debian proot, with SBOM, source archive, delivery manifest and checksums. It still declares `contents: write` at workflow scope.

**Preferred integration:**
1. Keep verification and artifact generation read-only.
2. Put release publication in a separate job with narrowly scoped `contents: write`.
3. Require a version tag or explicitly approved main-branch dispatch for publishing.
4. Keep a native Android APK/AAB claim out of the release manifest until an actual signed Android project/build exists.
5. Test the final release workflow on a non-production test tag before enabling a real release.

## 6. Cross-PR security invariants

The following #36 controls must not be lost during integration:

- Never trust caller-controlled `X-Forwarded-For` or `X-Real-IP` without proven trusted-proxy overwrite and direct-origin blocking.
- The current shared SQLite rate-limit buckets remain a public-launch availability blocker; do not call them per-client abuse protection.
- Keep payment disabled until callback signature verification, replay defense, idempotency, reconciliation and negative tests pass.
- Do not expose privileged admin/customer-data routes until server-side identity, session lifecycle, RBAC, CSRF/origin policy and audit tests are implemented.
- Keep strict bounded JSON parsing, security headers, CodeQL, dependency audit and SHA-pinned GitHub Actions.
- A green CI run does not establish hosted deployment, production security or real-device acceptance.

## 7. Recommended integration sequence

1. **Architecture decision:** product owner approves online/native, local-first/PWA, or two formally separated profiles.
2. **Canonical product contract:** update README, roadmap, architecture docs and delivery definitions from that decision.
3. **Runtime boundary:** decide whether SQLite/Termux remains a supported profile or becomes legacy; define migration and backup obligations.
4. **Workflow reconciliation:** combine CI and release workflows with least privilege; retain only checks applicable to the selected profile.
5. **Lockfile:** review #35's generated candidate, verify it against the final package manifest, commit it, and use `npm ci`.
6. **Security merge candidate:** integrate #36 into a temporary branch based on the selected product baseline; resolve Checkout and Studio paths deliberately.
7. **Combined verification:** run full CI, CodeQL, dependency audit, backup/restore tests, profile-specific checks and build on the exact combined commit.
8. **Operational acceptance:** verify hosting, trusted proxy, per-client rate limiting, secrets/settings, backup restore, identity/RBAC and real-device RTL/LTR behavior.
9. **Human approval:** only then consider merge and deployment as separate approvals.

## 8. Explicit non-actions

- No changes were made to PR #34 or PR #35 branches.
- No branch was force-pushed or rewritten.
- No PR was merged.
- No production deployment was initiated.
- This document is a technical reconciliation proposal, not product-owner approval.
