# Commercial Foundation — Phase 5

> [!IMPORTANT]
> **Historical migration record.** This guide describes the supplied archive phase. Its old `cp` commands must not be replayed over `main`: reviewed, newer implementations already exist in the repository. See `COMMERCIAL-MASTER-INDEX.md` for the reconciled state.

This phase supplies local SQLite backup/restore scripts and a CI workflow that prefers `npm ci` when a lockfile exists.

The scripts are now imported under `scripts/`. The CI workflow is updated. **The archive did not include `package-lock.json`; REL-01 remains open until a real lockfile is generated, committed and used by CI.** A restore drill is also still required.