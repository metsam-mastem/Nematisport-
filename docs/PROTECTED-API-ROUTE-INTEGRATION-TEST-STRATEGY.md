# Protected API Route Integration Test Strategy

**Decision date:** 2026-12-26  
**Status:** Implemented and CI-verified for all 13 protected customer, manager and administrator route handlers.  
**Evidence update:** 2027-01-01, PR #157 merged as `220055e2fcb5c5d3a54df106129a8f69f40c4103`.  
**Related:** PRs #112 and #157; issue #101.

## Decision

Use the built production Next.js application as an isolated HTTP server, backed by a disposable SQLite database, and exercise the real HTTP routes after `npm run build`.

This verifies the built App Router route adapters and production server request path without copying handler logic into tests.

## Isolation model

- Allocate a unique temporary directory and SQLite database for each test run.
- Seed deterministic fixture identities, role bindings, sessions, customer inquiry, paid order and checkout request.
- Include both a manager identity with its own customer binding and a manager-only identity, so tests reflect actual role composition.
- Use only local fixture sessions; no live OIDC provider credentials or production secrets.
- Start the built Next server with `NEMATISPORT_DB_PATH` pointing to the temporary database.
- Probe readiness through the health endpoint before running assertions.
- Stop the server and remove temporary database files in test cleanup.
- Never point this harness at a production or shared database.

## Verified route coverage

| Route family | Covered handlers | Verified behavior |
|---|---:|---|
| Customer account reads | 3 | Anonymous denial; owner-scoped access where capability exists; manager-only denial; no-store. The inquiries route currently denies customer access because `inquiries:read:self` is not granted to the customer role. |
| Administrator reads | 2 | Admin success; customer/manager denial; anonymous denial; no-store. |
| Administrator mutations | 2 | Role assignment and suspension; Origin, role, UUID and self-suspension boundaries; no-store. The suspension UUID regex defect was found and fixed by PR #157. |
| Manager reads | 3 | Assigned-scope access and cross-scope isolation; no-store. |
| Manager mutations | 3 | Inquiry status, production status and checkout-request item review; anonymous, cross-origin, wrong-scope and malformed-ID denial plus authorized state mutation. |

**Result:** 13/13 protected customer, manager and administrator route handlers pass the production-build HTTP integration suite on the merged PR #157 head.

## CI placement

Run the integration suite after the production build, then validate Docker Compose, build the production image and smoke-test container/database readiness. The merged PR #157 passed unit tests, typecheck, lint, npm audit, production build, route integration, Docker Compose validation, production Docker image build, container readiness smoke test, CodeQL and dependency advisory audit.

## Accepted limitations

- These 13 handlers exclude OIDC login/callback/logout entrypoints, public intake, health and payment routes; they are tracked separately in the API inventory.
- This does not exercise a live OpenID Provider, callback replay against a real provider, provider MFA, account recovery, hosted ingress or Android-native sign-in.
- Static route contracts and shared-handler unit tests remain separate evidence categories.
- A green CI run does not establish production readiness.
- The customer inquiries route currently returns 403 to a customer session because the customer role lacks `inquiries:read:self`; product intent must be confirmed before changing permissions.

## Remaining acceptance

- Configure a real OIDC provider in non-production and verify sign-in, callback, issuer/audience, state, nonce, PKCE, session expiry/revocation and replay rejection.
- Implement and test MFA/step-up and replay-resistant account recovery.
- Verify trusted ingress and distributed rate limiting under issue #83.
- Complete browser/device accessibility and workflow acceptance.

Do not close SEC-03 or claim production readiness until these independent gates have evidence.
