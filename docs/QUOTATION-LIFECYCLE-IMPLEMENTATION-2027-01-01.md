# Quotation Lifecycle Implementation — 2027-01-01

**Component:** NMS-COM-QUOTATION  
**Branch:** feat/responsive-commerce-experience  
**Status:** implementation committed; exact-head CI verification pending

## Implemented scope

- Independent quotation aggregate linked to an existing order inquiry and its customer.
- Immutable issued revisions; a new revision supersedes the prior issued revision.
- Integer-only monetary arithmetic with explicit ISO currency code.
- Header totals derived from line quantities, unit prices, line tax, discount, header tax and shipping.
- Idempotent revision creation using a caller-supplied key and request fingerprint.
- Customer-only acceptance/rejection for the linked customer; manager access is permission-checked against the inquiry.
- Stale revision and post-acceptance revision changes are rejected. Expired offers are explicitly audited and may be reissued as a new immutable revision while the inquiry remains in the quoted state.
- Append-only decision and audit records.
- Protected API endpoints for manager issue, customer read and decision.

## API surface

- POST /api/inquiries/{inquiryId}/quotations
- GET /api/quotations/{quotationId}
- POST /api/quotations/{quotationId}/decision

The issue endpoint requires an authenticated actor with inquiry update authority. The read endpoint permits the linked customer or an authorized inquiry reader. The decision endpoint permits only the linked customer. Managers may issue revisions but cannot record customer acceptance or rejection.

## Explicit limitations

- Persistence is currently SQLite through the repository's existing local database adapter. PostgreSQL runtime parity for the new quotation tables is NOT RUN and is not claimed.
- Quotation-to-order conversion is NOT IMPLEMENTED. An accepted offer does not silently create an order.
- Tax policy, VAT rates, legal invoice fields, delivery dates and payment instructions remain business-configurable. No legal or tax values are invented.
- PDF generation, email/SMS delivery and customer notification are NOT RUN.
- Browser workflow and accessibility verification are NOT RUN.
- No production activation has been performed.

## Sample-data policy

All sample product descriptions, prices, terms and dates must carry DEMO status. Demo values must not be published as live catalogue prices or customer offers.

## 2027-01-01 implementation update

The initial implementation now includes scoped manager authorization for inquiry updates/reads, customer ownership checks, a protected issue/read/decision API surface, and route integration test coverage for scope denial and customer acceptance.

The test and API files are committed, but exact-head CI execution is NOT RUN. The last successful CI run is on an earlier commit and does not prove this feature. PostgreSQL schema parity, browser verification, quotation-to-order conversion, PDF generation and external notifications remain NOT RUN.
