# Protected API Route Integration Test Strategy

**Decision date:** 2026-12-26  
**Status:** Initial approach accepted for the harness spike; expansion remains in progress.  
**Related:** PR #112, issues #101 and #111.

## Decision

Use the built production Next.js application as an isolated HTTP server, backed by a disposable SQLite database, and exercise the real HTTP routes after `npm run build`.

This is preferred over importing route modules into a separate test runtime because it verifies the built App Router route adapters and production server request path without copying handler logic into tests.

## Isolation model

- Allocate a unique temporary directory and SQLite database for each test run.
- Seed deterministic fixture identities, role bindings, sessions and one scoped inquiry.
- Use only local fixture sessions; no live OIDC provider credentials or production secrets.
- Start the built Next server with `NEMATISPORT_DB_PATH` pointing to the temporary database.
- Probe readiness through the health endpoint before running assertions.
- Stop the server and remove temporary database files in test cleanup.
- Never point this harness at a production or shared database.

## Initial route coverage

| Route | Initial assertions |
|---|---|
| `GET /api/account/orders` | Anonymous denial; customer success; manager session can see only its own customer view; no-store |
| `POST /api/manager/inquiries/[inquiryId]/status` | Anonymous denial; wrong-scope denial; cross-origin denial; denied requests do not mutate; scoped manager mutation persists |

The distinction between manager-role access and customer self-access is intentional: a manager identity may also have its own customer binding. Tests must assert the actual authorization contract rather than assuming a role is mutually exclusive.

## CI placement

Run the integration suite after the production build, then validate Docker Compose, build the production image and smoke-test container/database readiness. This ensures the test targets built route handlers rather than a development-only server.

## Accepted limitations

- Two of the 13 protected business/security route handlers are covered initially.
- This does not exercise a live OpenID Provider, callback replay against a real provider, provider MFA, recovery or hosted ingress.
- Static route contracts and shared handler unit tests remain separate evidence categories.
- Green CI does not establish production readiness.

## Expansion acceptance

For every remaining protected route, add:
- anonymous 401 and wrong-role 403 cases where applicable;
- wrong-owner and wrong-scope denial;
- malformed body/identifier and invalid Origin cases for mutations;
- no-store assertions on protected responses;
- persisted-state checks proving denied requests have no side effects;
- positive authorized behavior with the narrowest valid scope;
- session revocation/suspension behavior where the route depends on session state.

Do not close SEC-03 until all applicable route handlers and live staging gates have independent evidence.
