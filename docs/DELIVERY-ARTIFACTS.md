# Delivery and artifact engineering

## Scope

This repository uses a release pipeline that separates source changes, verification evidence, packaged artifacts, and deployment state. A successful build is not equivalent to a production release; a published release is not equivalent to a completed business workflow.

## Delivery states

Use only these evidence states:

- `PASS`: the exact check completed and evidence is available.
- `FAIL`: the check ran and failed.
- `NOT RUN`: no execution evidence exists.
- `BLOCKED`: execution cannot proceed because a prerequisite is missing.

Do not infer payment readiness, inventory accuracy, production capacity, or delivery dates from a successful software build.

## Artifact set

The `Release delivery` workflow produces:

| Artifact | Path | Purpose |
|---|---|---|
| Source snapshot | `source.tar.gz` | Immutable Git archive of the release commit |
| Software bill of materials | `sbom.cdx.json` | CycloneDX dependency inventory |
| Delivery manifest | `delivery-manifest.json` | Release identity, verification results, artifact inventory and deployment limitations |
| Checksums | `SHA256SUMS` | SHA-256 integrity verification for generated files |

Artifacts are uploaded to the GitHub Actions run for 90 days. A version tag (`v*`) also publishes a GitHub Release with the same files attached. Manual runs package evidence without publishing a version release.

## Release procedure

1. Merge reviewed changes to `main`.
2. Confirm CI passes: unit tests, TypeScript validation and production build.
3. Create and push a semantic version tag only for an approved release.
4. Run the `Release delivery` workflow.
5. Download the artifact bundle and verify checksums with `sha256sum -c SHA256SUMS`.
6. Inspect `delivery-manifest.json` and the SBOM.
7. Deploy to Preview/staging and run route, authentication, data, and critical workflow checks.
8. Promote to Production only after acceptance evidence is recorded.
9. Record the deployment ID, commit SHA, environment, URL, smoke-test result and rollback reference.

## Current platform baseline (2026-12-24)

| Area | State | Evidence / limitation |
|---|---|---|
| GitHub repository | PASS | Public repository; main branch writable |
| Unit tests / TypeScript / build | PASS | Main CI run 51597034738 (run #100) after Railway configuration merge; all verify steps succeeded |
| Vercel Production | PASS | Production deployment `dpl_BkiDqkL7r8po9igG3uAxhSwT5f9R`, alias `nematisport-platform.vercel.app`; currently serves commit `b8a29a53` |
| Vercel latest main | NOT RUN | No Production deployment of the latest main commit `9afc6878` was recorded in this audit |
| Railway project | PASS | Project and production environment created |
| Railway service deployment | BLOCKED | Railway GitHub App cannot read this repository yet |
| Supabase-backed enquiry | NOT RUN | Do not create real customer records as a smoke test |
| Payment production onboarding | BLOCKED | Merchant credentials and acceptance are not configured; sandbox stays enabled |
| Current stock/prices | NOT RUN | Must be verified from authoritative business records |
| Admin/RBAC completion | NOT RUN | Do not treat shared operator code as durable role-based identity |
| Full checkout UI | NOT RUN | Commerce APIs exist, but customer checkout flow is not complete |
| Release artifact execution | NOT RUN | PR #19 adds the workflow; no successful package artifact has been generated yet |

## Operational requirements

- Never commit API keys, service-role credentials, merchant secrets, private keys, or real customer data.
- Keep service-role credentials server-side only.
- Keep payment sandbox mode enabled until merchant approval and a successful end-to-end sandbox test.
- Do not use fabricated stock, prices, lead times, certifications, or in-house capacity.
- Preserve the last known-good production deployment and its alias until a replacement passes acceptance.
- Use Preview for risky changes; require explicit production approval for data migrations, payment activation, and destructive operations.
- Keep rollback instructions and the deployment commit SHA with each release.

## Known delivery gaps

- No package lockfile is currently committed; CI and release packaging use `npm install`. Add and commit a lockfile before claiming deterministic dependency installation.
- No complete Playwright acceptance suite is present in the current implementation plan.
- No verified backup/restore exercise is recorded.
- No production checkout acceptance, payment reconciliation, shipping integration, or operational notification evidence is recorded.
- Railway is not yet a running deployment target; the GitHub App authorization is a hard prerequisite.
- Vercel Production is still pinned to the earlier commerce foundation commit; later Studio/Firebase and Railway work has only appeared in non-production deployments until separately promoted.

## Change control

Every release candidate must identify:
- source commit and tag;
- test run and result;
- artifact names, media types and SHA-256 checksums;
- environment and deployment identifier;
- smoke-test evidence;
- unresolved risks and rollback target.
