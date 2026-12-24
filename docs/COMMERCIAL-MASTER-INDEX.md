# Nematisport Commercial Foundation — Master Index

**Canonical branch:** `main`  
**Archive import:** 2026-12-25  
**Status:** Foundation only; not a production-commerce completion claim.

## Imported package inventory
| Area | Repository location | Handling |
|---|---|---|
| Design tokens and UI primitives | `styles/`, `components/ui/` | Existing main-branch versions preserved |
| ProductCard and StoreCatalog | `components/` | Existing main-branch versions preserved |
| Studio shell and client | `components/studio/` | Existing main-branch versions preserved |
| Checkout presentation | `components/checkout-form.tsx` | Existing main-branch version preserved |
| Commercial design guidance | `docs/COMMERCIAL-DESIGN-SYSTEM.md` | Existing main-branch document preserved |
| Phase guides and gap analysis | `docs/APPLY-*.md`, `docs/COMMERCIAL-GAP-ANALYSIS.md` | Archive records; not copy-and-run instructions |
| Backup/restore | `scripts/`, `docs/OPS-BACKUP-RESTORE.md` | Imported; restore drill still required |
| Dependency lock guidance | `docs/REL-01-PACKAGE-LOCK.md` | Imported; lockfile itself was not in the archive |
| CI workflow | `.github/workflows/ci.yml` | Updated to prefer `npm ci` when lockfile exists |

## Archive reconciliation
Three archives were supplied: `ALL`, `phase4`, and `phase3`. The `ALL` archive contains the full phase4 file set and additional phase5/phase6 material. The phase3 archive has an older `styles/ui-primitives.css` revision.

Files already present in `main` were not overwritten with archive snapshots because the current versions contain subsequent reviewed changes. The historical phase guides are retained for provenance; do not re-run their old copy commands over the current tree.

## Still intentionally not implemented
- Authenticated admin/RBAC.
- Atomic inventory reservation and order lifecycle.
- Live payment callbacks and reconciliation.
- Verified Telegram-to-catalogue ingestion.

## Release gates
- Commit a real `package-lock.json`; CI fallback is temporary.
- Execute and record a non-production backup/restore drill.
- Complete security review of trusted proxy configuration and API boundaries.
- Keep request-only checkout semantics until the order and inventory lifecycle is implemented and tested.
