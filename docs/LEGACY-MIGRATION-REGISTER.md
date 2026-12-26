# Legacy Architecture Migration Register

**Status:** Open technical-debt register. Do not treat legacy components as approved target architecture.

| Area | Current repository evidence | Target disposition | Safe removal gate |
|---|---|---|---|
| Persistence | `lib/local-db.mjs`, `lib/local-db.test.mjs`, `NEMATISPORT_DB_PATH` | Hosted PostgreSQL repository + migrations | All routes/services migrated; integration/E2E pass; data migration and rollback verified |
| Inquiry and checkout persistence | API routes call local database helpers | Hosted database-backed services | No runtime imports of local-db; concurrency/idempotency tests pass |
| Rate limiting and audit | SQLite tables in `lib/local-db.mjs` | Trusted edge/API rate limiting + durable online audit store | Hosted controls deployed and tested under multi-instance conditions |
| PWA | `app/manifest.ts`, `public/sw.js`, PWA registration | Keep as web installability enhancement; not Android APK | Native Android is separately built, signed and tested |
| Telegram media | `scripts/sync-telegram-media.mjs`, manifest and media directory | Keep only if approved media provenance workflow remains useful | Data rights, currentness and media pipeline owner confirmed |

## Rules
- Do not delete `lib/local-db.mjs` or its consumers until hosted persistence replacement is implemented; doing so now would break the current application.
- Do not describe the current PWA as a native Android app.
- Each removal must be a separate reviewed change with tests and rollback evidence.
- Keep current production behavior operational until replacement paths pass staging and migration verification.
