# Nematisport Commercial Foundation — Master Index

**Canonical branch:** main  
**Status:** Foundation only; not a production-commerce completion claim.

## Current package inventory
| Area | Repository location | Handling |
|---|---|---|
| Design tokens and UI primitives | styles/, components/ui/ | Shared presentation layer |
| ProductCard and StoreCatalog | components/ | Catalogue presentation |
| Checkout presentation | components/checkout-form.tsx | Request-only semantics |
| Commercial design guidance | docs/COMMERCIAL-DESIGN-SYSTEM.md | UI rules |
| Phase guides and gap analysis | docs/APPLY-*.md, docs/COMMERCIAL-GAP-ANALYSIS.md | Historical records; not copy-and-run instructions |
| Backup/restore | scripts/, docs/OPS-BACKUP-RESTORE.md | Restore drill still required |
| Dependency lock guidance | docs/REL-01-PACKAGE-LOCK.md | Lockfile itself remains open |
| CI workflow | .github/workflows/ci.yml | Verify current workflow before release |

## AI subsystem removal
AI Studio routes, UI, local inference API, prompt/tool helpers, model installers, model environment variables and AI-specific operating documentation are being removed on the cleanup branch. Historical Git branches and commits remain untouched for provenance and rollback. This index describes the target architecture after the cleanup PR is accepted.

## Still intentionally not implemented
- Authenticated admin/RBAC.
- Atomic inventory reservation and order lifecycle.
- Live payment callbacks and reconciliation.
- Verified Telegram-to-catalogue ingestion.

## Release gates
- Commit a real package-lock.json; use npm ci.
- Execute and record a non-production backup/restore drill.
- Complete security review of trusted proxy configuration and API boundaries.
- Keep request-only checkout semantics until the order and inventory lifecycle is implemented and tested.
