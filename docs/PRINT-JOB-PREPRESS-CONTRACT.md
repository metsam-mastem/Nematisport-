# Print Job Intake and Prepress Readiness Contract

**Status:** Implemented as a pure validation contract; not connected to customer intake, persistence, manager APIs or production execution.

## Purpose

Capture a minimum technical brief for a commercial print enquiry without treating a complete form as a feasibility decision, quotation, production approval or delivery commitment.

## Required inputs

| Field | Accepted values / rule |
|---|---|
| Process | DTF, transfer, sublimation, screen, offset, digital, textile, large-format or other |
| Quantity | Positive safe integer, maximum 10,000,000 |
| Substrate | Non-empty text, maximum 120 characters |
| Width / height | Positive finite numbers, maximum 100,000 |
| Dimension unit | mm, cm or m |
| Color process | full_color, spot_color, mono or unknown |
| Artwork status | missing, pending, available or not_required |

Optional finishing entries are deduplicated and bounded to 40 characters each. Notes are trimmed and bounded to 1,000 characters.

## Readiness states

- `invalid`: at least one supplied value violates the contract.
- `incomplete`: one or more required fields are absent.
- `artwork_pending`: the brief is complete, but artwork is missing or pending.
- `ready_for_preflight`: the brief is complete and artwork is available or not required.

**Ready for preflight is not production approved.** A qualified operator must still review artwork, dimensions, resolution, bleed, color profile, fonts, transparency, substrate/process compatibility, finishing and any required proof. The validator does not estimate price, capacity, feasibility or lead time.

## Current implementation

- `lib/print-job-domain.mjs`: deterministic, side-effect-free validator.
- `lib/print-job-domain.test.mjs`: contract tests for missing data, readiness, artwork pending, invalid values and normalization.

## Deliberately out of scope

- Database tables or migrations.
- Customer-facing form or manager UI.
- File upload, malware scanning, artwork storage or access control.
- PDF/image preflight, color conversion, imposition or RIP.
- Work-order creation, stock/material consumption, supplier assignment, QC or dispatch.
- Payment, quotation or order-state changes.

## Next implementation gates

1. Attach the brief to an enquiry using a server-generated identifier and validated ownership.
2. Add secure artwork upload with MIME/content inspection, size limits, private storage and audit trail.
3. Build a human preflight checklist and proof/approval evidence record.
4. Only then connect approved print jobs to the existing paid-order production workflow.
5. Add persistence and SQLite/PostgreSQL parity before exposing operational records.

## Verification

Run `npm test` and `npm run typecheck`. The branch must also pass exact-head GitHub Actions before the contract can be treated as CI-verified. No runtime or production workflow is claimed by this change.
