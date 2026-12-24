# Commercial Archive Import Record

**Imported:** 2026-12-25  
**Source attachments:** `nematisport-commercial-ALL.tar.gz`, `nematisport-commercial-phase4.tar.gz`, `nematisport-commercial-phase3.tar.gz`

## Reconciliation result
- The ALL archive contains 27 files (98,058 uncompressed bytes).
- Every file in phase4 is present byte-for-byte in ALL.
- Phase3 contains 15 files; 14 match ALL exactly. Its only differing shared file is the older `styles/ui-primitives.css`.
- ALL therefore served as the canonical archive snapshot.

## Import policy
The current `main` branch already contains reviewed UI components, design tokens, and styles from earlier work. Those live files differ from the archive snapshots and were deliberately **not overwritten**. This preserves later accessibility, mobile layout, identifier, and safety fixes.

New operational documentation and scripts were imported:
- Commercial gap analysis, master index, landing/token bridge, OPS and REL guides.
- Historical phase guides, rewritten with warnings so old copy commands cannot accidentally overwrite current code.
- Local SQLite backup and restore scripts.
- CI workflow updated to use `npm ci` when `package-lock.json` exists and to warn while falling back to `npm install`.

## Explicitly not included
- No `package-lock.json` was present in the archives. REL-01 remains open.
- No live database, environment secret, media library, model weight or production data was imported.
- No claim is made that backup/restore has passed a real restore drill.
- No catalogue, inventory, order reservation, payment, admin/RBAC or production behavior was added by this archive import.

## Required follow-up
1. Generate and commit the real lockfile from the repository's `package.json`.
2. Run CI and confirm the `npm ci` branch is taken.
3. Execute a non-production backup/restore drill and record evidence.
4. Review the PR diff and CI before merging this import.
