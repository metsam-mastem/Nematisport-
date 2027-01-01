# Post-merge security review — 2026-12-26

## Reviewed baseline

- Initial review baseline: `cb686493b4848e6a84d41a405762bb12d2d311d7`; current main advanced to `4f3b9abf996bfdd0f04f4d61bb317cfd6c745552` after the OIDC web-login PR #50 merged.
- Merged PRs observed: #35 (runtime/AI removal policy), #37 (RBAC foundation), #38 (hosted platform cleanup), #39 (persistent identities and revocable sessions).
- Main CI run `51966753757` completed successfully on this commit.
- Main security analysis run `51966755398` completed successfully, and release-delivery run `51966753794` completed successfully on this commit. This validates the CI/security-analysis/package workflow runs, not a production deployment.
- The Telegram media mirror workflow failed independently: run `51966753842`, job `160672174575`, because one manifest URL returned HTTP 404. Its 10 pipeline unit tests passed. This is a stale/missing upstream asset, not a failure of the main CI test suite.

## Identity implementation boundary

Implemented on main:
- Persistent user, external identity, role binding and session tables.
- External identity lookup keyed by exact issuer + provider subject; no email-based account linking.
- New external identities receive customer-only access.
- Opaque random bearer sessions; only SHA-256 token digests are stored.
- Session expiry, revocation, suspension and role-change session invalidation.
- Scoped manager role and global admin guardrails; normal role assignment refuses admin elevation.
- Logout revokes the persisted session.

Not implemented / not qualified:
- Generic web OIDC Authorization Code + PKCE login, callback validation and HttpOnly opaque session cookie were added by merged PR #50. Production still requires real provider credentials, exact registered redirect URI and provider-specific integration verification.
- No account recovery or MFA / step-up flow.
- No operational admin API or UI for safe role provisioning.
- Manager/admin pages are guarded portal shells, not complete data-management applications.
- Business API routes still require per-route authorization and ownership/scope tests before exposing customer or operational data.

Do not describe authentication as production-ready. OIDC issuer, audience, signature, nonce, state and PKCE validation must precede `findOrCreateExternalIdentity`.

## Workflow findings

- Main CI succeeded, but its workflow previously relied on mutable action tags and had no explicit top-level read-only permission boundary.
- Release delivery previously granted `contents: write` to the entire workflow/job, although packaging is read-only and only tag publication needs write access.
- The companion hardening change pins checkout/setup-node to reviewed full commit SHAs, declares read-only CI/package permissions, adds concurrency/timeout controls, and moves release publication into a separate tag-only job with `contents: write`.
- Artifact upload remains on the upstream `actions/upload-artifact@v4` major tag and should be pinned to a reviewed full SHA in a follow-up once the selected release is verified.

## Telegram media sync

The current failure is a manifest provenance problem: one upstream Telegram CDN URL no longer resolves (HTTP 404). Do not silently skip missing assets or mark the mirror verified. The exact failing URL was not exposed in the job log. The media workflow has now been hardened on the follow-up branch: network download and validation run with read-only permissions, verified output is uploaded as an artifact, and a separate write-capable job opens a review PR instead of pushing directly to main. The stale URL still requires identification and a seller-approved replacement or a provenance-preserving removal; do not mark the mirror verified until that is resolved.

## Release blockers

1. Configure the OIDC provider and complete provider-specific integration tests, redirect URI validation and deployment-secret review.
2. Add server-side authorization to every protected business API, with customer ownership and manager scope enforcement.
3. Establish recovery, MFA/step-up and audited admin bootstrap.
4. Verify backup/restore on the actual persistent hosting volume.
5. Establish trusted ingress and per-client/distributed rate limiting; do not trust caller-supplied forwarding headers.
6. Verify payment callback signature, replay defense, idempotency and reconciliation before enabling payment.
7. Resolve stale Telegram manifest media and review the write-capable sync workflow.
8. Verify current security workflow and release artifact runs; any temporary managed preview is separate from the self-hosted production target and no production deployment is claimed.
