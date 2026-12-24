# REL-01 — Deterministic Dependency Installation

## Current requirement
Commit a `package-lock.json` generated from the repository's actual `package.json` and supported Node/npm toolchain. Do not fabricate or hand-author the lockfile.

## Local procedure
```bash
npm install
npm ci
npm run test
npm run typecheck
npm run lint
npm run build
```

Review the generated lockfile and dependency changes before committing it.

## CI behavior
The imported workflow prefers `npm ci` when `package-lock.json` exists and warns/falls back to `npm install` while it is absent. A fallback is not closure of REL-01.

## Acceptance
- Lockfile committed and in sync with `package.json`.
- CI uses `npm ci` without fallback.
- Tests, typecheck, lint, audit and production build pass on the lockfile-backed run.

**Status:** Open until the lockfile is committed and CI proves the deterministic path.
