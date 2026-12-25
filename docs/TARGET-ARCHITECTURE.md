# Target Architecture — Online Web + Android

**Status:** Target architecture; migration required from legacy local implementation.

## 1. System shape

```text
Public Web / Customer Web App / Staff Web App
                    |
          Native Android Application
                    |
             HTTPS / JSON API
                    |
       Authentication + Authorization
                    |
       Domain Services / Validation
                    |
   PostgreSQL — Object Storage — Audit Log
                    |
       Payments / Messaging / Shipping
                    |
     Optional AI Gateway (server-side)
```

## 2. Client responsibilities

### Web
- Next.js, React and TypeScript.
- Responsive, accessible, Persian RTL and English LTR.
- Public SEO pages and authenticated role-based workspaces.
- No direct database access or trusted client-side business decisions.

### Android
- Native Kotlin and Jetpack Compose.
- Secure token/session storage using Android platform facilities.
- Typed API client, explicit loading/error/retry states and deep-link support.
- No embedded database as the source of truth; local cache, if later justified, is non-authoritative and outside this product baseline.
- Distribution through a signed Android release artifact.

## 3. Backend responsibilities

- Versioned HTTPS API (for example `/api/v1`).
- Authentication, session lifecycle, RBAC and resource-level authorization.
- Validation, pricing, stock, order, payment and production state machines.
- Idempotency for retryable mutations.
- Audit events and operational telemetry.
- Provider adapters for payments, messaging, shipping and optional AI.
- No provider credentials in web or Android bundles.

## 4. Data and storage

- Target relational database: managed PostgreSQL.
- Object storage for product media, artwork, generated creative assets and business documents.
- Database migrations are reviewed, versioned and reversible where practical.
- Backups, point-in-time recovery, restore drills and retention policy are mandatory.
- SQLite/local persistence is legacy migration scope only; it is not an approved multi-user online datastore.

## 5. Security boundaries

- HTTPS only outside local developer environments.
- Server-side authorization on every protected operation; UI visibility is not authorization.
- Secrets in deployment secret management, never committed or shipped to clients.
- Strict upload type/size validation, malware scanning where appropriate, opaque object keys and signed short-lived access.
- Rate limits at trusted edge/API boundaries; proxy identity is accepted only from configured trusted proxies.
- Payment callbacks require signature verification, replay protection, idempotency and reconciliation.
- Tenant/customer ownership checks apply to every resource read and mutation.

## 6. AI boundary

All model access passes through a server-side AI gateway. The gateway applies role checks, tool allowlists, bounded context, output validation, usage limits and audit. AI is optional and cannot directly commit high-impact business mutations.

## 7. Migration sequence

1. Establish hosted database schema, migration process and deployment secrets.
2. Replace local SQLite repository access with server database repositories.
3. Move uploads/media to managed object storage.
4. Implement production authentication, RBAC and API versioning.
5. Complete order, inventory, payment and production state machines.
6. Build and verify native Android against the same API.
7. Add E2E release gates and operational recovery evidence.
