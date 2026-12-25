# Order Inquiry Data Contract

**Status:** Existing endpoint contract; persistence implementation is legacy and must migrate before online multi-user production.

## Endpoint
- Method: POST
- Path: /api/inquiries
- Content type: application/json
- Success: 201 Created
- Validation failure: 422
- Persistence unavailable: 503

## Inquiry types
- apparel_custom: custom sports/combat apparel manufacturing
- print_job: commercial or garment printing
- wholesale: wholesale product enquiry

## Required fields
- name: 2–120 characters
- phone: 8–24 characters
- type: one of the inquiry types above
- quantity: integer, 1–100000
- details: 10–5000 characters
- email: optional, valid email address

## Current implementation
The current route persists validated inquiries through `lib/local-db.mjs` into SQLite. This is a legacy single-instance implementation detail, not the approved target online data architecture.

## Target online behavior
- Persist inquiries in the hosted relational database through a server-side repository.
- Apply server-side validation, abuse controls and idempotency where retry semantics require it.
- Associate authenticated submissions with the customer identity; support guest enquiries only under an explicit privacy and abuse policy.
- Expose read/update operations only to authorized staff and the owning customer where applicable.
- Record status changes and staff actions in an audit trail.
- Return controlled 503 responses when the authoritative persistence service is unavailable.

Do not claim multi-user online readiness until the database migration, authorization, customer isolation and E2E tests are complete.
