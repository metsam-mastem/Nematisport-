# Print Job Intake and Prepress Readiness Contract

**Status:** Domain validator is implemented and connected to the existing `/studio` enquiry evaluator. Persistence, artwork upload, manager review and production execution are not implemented by this change.

## Purpose

Capture a minimum technical brief for a commercial print enquiry without treating a complete form as a feasibility decision, quotation, production approval or delivery commitment.

## Domain contract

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

## Integration with the current Order Studio

- `lib/print-job-domain.mjs`: deterministic, side-effect-free print brief validator.
- `lib/print-job-domain.test.mjs`: domain contract tests.
- `lib/order-studio.mjs`: maps the current print enquiry fields into the print readiness contract.
- `lib/order-studio.test.mjs`: tests the adapter, including invalid dimensions and pending artwork.
- `components/order-studio.tsx`: displays the separate prepress readiness state in the live order summary.
- The existing enquiry submission route and storage contract remain unchanged.

**Current UI adapter limitations:** The existing form expresses dimensions in centimetres, uses a free-text print category, and does not ask for a separate color-process selection. The adapter therefore maps the unit to cm, uses the generic `other` process code while preserving the original category text in the enquiry, and records color process as unknown. Artwork text is classified conservatively as available, not required, pending or missing. These mappings are intake hints, not technical determinations. A future UI increment should add explicit process and color selections, configurable units, and a reviewed artwork status.

## Deliberately out of scope

- Database tables or migrations.
- Private artwork upload, malware scanning, storage or access control.
- PDF/image preflight, color conversion, imposition or RIP.
- Manager approval, proof sign-off or evidence ledger.
- Work-order creation, stock/material consumption, supplier assignment, QC or dispatch.
- Payment, quotation or order-state changes.

## Next implementation gates

1. Add explicit structured print process, color process and unit fields to Order Studio.
2. Add secure artwork upload with MIME/content inspection, size limits, private storage and audit trail.
3. Build a human preflight checklist and proof/approval evidence record.
4. Add persistence and SQLite/PostgreSQL parity before exposing operational records.
5. Only then connect approved print jobs to the existing paid-order production workflow.

## Verification

Focused Order Studio adapter tests: 7/7 passed in an isolated Node test harness using the committed domain logic. Exact-head GitHub Actions, full repository `npm test`, typecheck, lint and build have not yet been verified. No production deployment or database migration was performed.
