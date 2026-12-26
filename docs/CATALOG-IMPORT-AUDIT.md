# Catalogue Import Audit

The source-derived catalogue is evidence for discovery, not a live commercial catalogue. Do not publish historical price or stock statements as current facts.

## Run
```bash
node scripts/audit-catalog-import.mjs
```

Optional source paths:
```bash
node scripts/audit-catalog-import.mjs path/to/import-draft.json path/to/media-manifest.json
```

The command prints a JSON report containing product/media counts, error/warning counts, stable issue codes and a conservative `publishable` boolean. Exit code 1 means structural errors were found.

## Checks
- Unique product codes and required product identity.
- Source post URL and strict calendar-date validity.
- Age of source evidence relative to extraction date (default threshold: 180 days).
- Explicit import approval, currency confirmation and current stock evidence.
- Ambiguous grouped price labels.
- Product-to-media manifest coverage, orphan records and duplicate media codes.
- Local media path shape and SHA-256 digest syntax.

## Important boundaries
- The audit is read-only. It does not import records into SQLite, change product status, set prices, create SKUs or publish products.
- A digest's syntax is checked; the audit does not read the binary file and recompute its SHA-256.
- Source status is not proof of current availability.
- `publishable: true` means only that the import evidence passed configured checks. It is not a substitute for seller approval, rights review, price confirmation, inventory count or legal review.
- Historical prices remain quarantined until the seller confirms amount, currency, unit, applicable variant and validity period.

## Current review blockers
The current draft remains unapproved, currency is unconfirmed, some source posts are stale, some price groups have ambiguous variant mapping, and at least one draft item has no matching media record. These are review findings, not data to auto-correct.
