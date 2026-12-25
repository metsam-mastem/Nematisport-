# Legacy Runtime Migration Register

**Status:** Open technical-debt register. Do not treat legacy components as approved product architecture.

| Area | Current repository evidence | Target disposition | Safe removal gate |
|---|---|---|---|
| Persistence | `lib/local-db.mjs`, `lib/local-db.test.mjs`, `NEMATISPORT_DB_PATH` | Hosted PostgreSQL repository + migrations | All routes/services migrated; integration/E2E pass; data migration and rollback verified |
| Inquiry and checkout persistence | `app/api/inquiries`, `app/api/checkout/requests` call local database helpers | Hosted database-backed services | No runtime imports of local-db; concurrency/idempotency tests pass |
| Rate limiting and audit | SQLite tables in `lib/local-db.mjs` | Trusted edge/API rate limiting + durable online audit store | Hosted controls deployed and tested under multi-instance conditions |
| AI Studio | `app/api/studio/chat`, `app/studio`, `app/en/studio`, `components/studio` | Optional server-side AI gateway; no local model | Provider-neutral gateway, auth/RBAC, budgets and safe failure behavior exist |
| AI helpers | `lib/studio-context.mjs`, `lib/studio-tools.mjs`, `lib/studio-interactions.mjs` and tests | Reuse selected read-only tool concepts only if product use case approved | New server-side tool registry and API/E2E coverage replace prototype code |
| PWA | `app/manifest.ts`, `public/sw.js`, `components/pwa-register.tsx` | Keep as web installability enhancement if useful; not Android APK | Native Android is separately built, signed and tested |
| Telegram media | `scripts/sync-telegram-media.mjs`, manifest and media directory | Keep only if approved media provenance workflow remains useful | Data rights, currentness and media pipeline owner confirmed |

## Rules

- The obsolete Termux scripts and local-only setup/backup documents have been removed from the product onboarding path.
- Do not delete `lib/local-db.mjs` or its consumers until the hosted persistence replacement is implemented; doing so now would break the current application.
- Do not ship the local AI Studio as an online capability. It must be removed or replaced by the approved hosted AI gateway before any online AI feature is enabled.
- Do not describe the current PWA as a native Android app.
- Each removal must be a separate reviewed change with tests and rollback evidence.
