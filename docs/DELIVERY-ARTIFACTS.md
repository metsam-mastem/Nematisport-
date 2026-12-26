# Delivery and artifact engineering

## Scope
The release pipeline separates source changes, verification evidence and packaged artifacts. A successful build is not equivalent to a production release or a completed business workflow.

## Delivery states
- PASS: the exact check completed and evidence is available.
- FAIL: the check ran and failed.
- NOT RUN: no execution evidence exists.
- BLOCKED: execution cannot proceed because a prerequisite is missing.

## Artifact set
The Release delivery workflow produces an ARM64 standalone runtime, source snapshot, CycloneDX SBOM, delivery manifest and SHA-256 checksums. The runtime targets ARM64 Linux with glibc inside Debian proot on Android; it is not an APK or a native Termux/Bionic binary.

## Current baseline
| Area | State | Evidence / limitation |
|---|---|---|
| GitHub source and CI | NOT RUN in this change | Requires CI run on proposed commit |
| SQLite persistence | IMPLEMENTED | Inquiry, catalogue, order, stock, rate-limit and audit tables exist |
| AI/LLM/model runtime | PASS on baseline commit `34f66253169e114e43e2b9fcd54a15db1957f834` | Active Studio routes, model setup and local inference scripts removed; final-head CI still pending |
| PWA manifest and service worker | IMPLEMENTED | Installable PWA shell; runtime server remains required |
| Native Android APK | NOT RUN | Not produced by this PWA package |
| External payments | BLOCKED | Disabled in local-only mode |
| Active product catalogue | NOT RUN | Historical Telegram prices and stock remain unverified |
| Product administration | NOT RUN | Authenticated catalogue management remains required |
| Backup/restore exercise | NOT RUN | Actual target-device drill remains required |

## Release procedure
1. Review and approve the change set.
2. Confirm CI passes: unit tests, TypeScript validation, lint, dependency audit and production build.
3. Create a semantic version tag only for an approved release.
4. Run Release delivery.
5. Verify artifact checksums and inspect the manifest and SBOM.
6. Record device, OS, runtime, database path and smoke-test results.

## Operational requirements
- Never commit API keys, merchant secrets, private keys, model weights, SQLite files or real customer data.
- Back up SQLite before updates or device migration.
- Keep payment disabled until a public callback runtime and end-to-end sandbox verification exist.
- Do not use fabricated stock, prices, lead times, certifications or in-house capacity.
- Preserve the last known-good source revision and database backup before schema changes.
- No AI/LLM/model runtime, model downloads, AI routes, prompts or AI dependencies may be reintroduced without a separately approved architecture decision.

## Known delivery gaps
- No package lockfile is currently committed; CI and release packaging use npm install. REL-01 remains open.
- No complete Playwright acceptance suite is present.
- No verified database backup/restore exercise is recorded.
- No native Android APK has been generated.
- No production checkout/payment acceptance or shipping integration is recorded.

## Change control
Every release candidate must identify source commit and tag, test run and result, artifact names and SHA-256 checksums, target device/runtime, smoke-test evidence, unresolved risks and rollback target.
