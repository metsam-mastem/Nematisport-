# Platform bundle reconciliation — 2026-12-26

**Input:** `Nematisport-Platform-Bundle.zip`  
**SHA-256:** `a0c7e879bb155d23579a7001d1404ed551578613adf412384072146d0869be38`  
**Size:** 1,860,079 bytes  
**ZIP entries:** 280

## Snapshot composition

The archive contains a full Next.js application snapshot: app routes, API handlers, components, libraries and tests, product/catalog data, public image assets, styles, schemas, scripts, Docker/Railway configuration, GitHub Actions workflows, package manifests and project/security documentation.

## Handling decision

This archive is a reference snapshot, not a patch. Its documentation includes repeated security and operational documents also present in the repository. Its code may predate later merged commits (including current security contracts and Next Image work). Therefore no bulk extraction or overwrite was applied to main.

## Safe reconciliation rules

- Current main is canonical for live source.
- Use the snapshot only to recover missing assets or compare a specific file when a concrete issue warrants it.
- Never overwrite a current route, workflow, identity library, manifest or lockfile solely because it exists in the ZIP.
- Preserve catalog provenance and verified local assets; do not infer product/image relationships.
- Any selected source change must be made on a dedicated branch with focused tests and a PR.

## Intake verification

All 280 ZIP entries were enumerated. The snapshot contains source files, tests, documentation and binary assets. The original archive is retained as a conversation attachment; this record preserves its fingerprint and reconciliation policy.
