# Catalogue Import Audit

The Telegram-derived catalogue is evidence for discovery, not a live commercial catalogue. Do not publish historical price or stock statements as current facts.

## Run

```bash
node scripts/audit-catalog-import.mjs
```

Optional explicit source paths:

```bash
node scripts/audit-catalog-import.mjs path/to/import-draft.json path/to/media-manifest.json
```

The command prints a JSON report containing product/media counts, error/warning counts, stable issue codes and a conservative `publishable` boolean. Exit code 1 means structural errors were found.

## Checks

- Unique product codes and required product identity.
- Source post URL and strict calendar-date validity.
- Age of source evidence relative to the extraction date (default threshold: 180 days).
- Explicit import approval, currency confirmation and current stock evidence.
- Ambiguous grouped price labels such as `S_M_L_XL` and `XL2`.
- Product-to-media manifest coverage, orphan media records and duplicate media codes.
- Local media path shape and SHA-256 digest syntax.

## Important boundaries

- The audit is read-only. It does not import records into SQLite, change product status, set prices, create SKUs or publish products.
- A digest's syntax is checked; this audit does not read the binary file and recompute its SHA-256. A separate media-integrity job must do that.
- A source status of `out_of_stock` or `unknown` is never treated as proof of current availability.
- `publishable: true` means only that this import evidence passed these configured checks. It is not a substitute for seller approval, rights review, price confirmation, inventory count or legal review.
- Historical Telegram prices remain quarantined until the seller confirms amount, currency, unit, applicable size/variant and validity period.

## Current known review blockers

The current draft has `draft_requires_commercial_review` and `currencyStatus: unconfirmed`. Several source posts are older than 180 days; some price groups have ambiguous size mapping; at least one draft item has no matching media record. These are expected review findings, not data to auto-correct.
