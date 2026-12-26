# Delivery and artifact engineering

## Scope
The release pipeline separates source changes, verification evidence and packaged artifacts. A successful build is not equivalent to a production release or a completed business workflow.

## Delivery states
- PASS: the exact check completed and evidence is available.
- FAIL: the check ran and failed.
- NOT RUN: no execution evidence exists.
- BLOCKED: execution cannot proceed because a prerequisite is missing.

## Artifact set
The release pipeline produces a Node.js standalone application package, source snapshot, CycloneDX SBOM, delivery manifest and SHA-256 checksums. The package is a server deployment artifact, not a native Android APK.

## Current baseline
| Area | State | Evidence / limitation |
|---|---|---|
| GitHub source and CI | NOT RUN in this change | Requires CI run on proposed commit |
| SQLite persistence | IMPLEMENTED | Inquiry, catalogue, order, stock, rate-limit and audit tables exist |
| Web manifest and service worker | IMPLEMENTED | Installable web shell; server runtime remains required |
| Native Android APK | NOT RUN | Not produced by this package |
| External payments | BLOCKED | Disabled pending callback and reconciliation qualification |
| Active product catalogue | NOT RUN | Historical Telegram prices and stock remain unverified |
| Product administration | NOT RUN | Authenticated catalogue management remains required |
| Backup/restore exercise | NOT RUN | Hosted target recovery drill remains required |

## Release procedure
1. Review and approve the change set.
2. Confirm CI passes: unit tests, TypeScript validation, lint, dependency audit and production build.
3. Create a semantic version tag only for an approved release.
4. Run release delivery.
5. Verify artifact checksums and inspect the manifest and SBOM.
6. Record deployment target, runtime, database location and smoke-test results.

## Operational requirements
- Never commit API keys, merchant secrets, private keys, database files or real customer data.
- Back up persistent data before schema changes or deployment migration.
- Keep payment disabled until a public callback runtime and end-to-end sandbox verification exist.
- Do not use fabricated stock, prices, lead times, certifications or in-house capacity.
- Preserve the last known-good source revision and database backup before schema changes.

## Known delivery gaps
- No complete Playwright acceptance suite is present.
- No verified hosted database backup/restore exercise is recorded.
- No native Android APK has been generated.
- No production checkout/payment acceptance or shipping integration is recorded.

## Change control
Every release candidate must identify source commit and tag, test run and result, artifact names and SHA-256 checksums, target environment, smoke-test evidence, unresolved risks and rollback target.
