# Catalogue Approval Gate Contract

**Status:** Implemented as a pure domain evaluator; persistence and privileged mutation API are not yet implemented.

## Purpose

Prevent a structurally valid source import from being mistaken for a commercially approved, legally usable and currently available product. The evaluator is deterministic and side-effect free. It does not import, publish, mutate stock, set prices or write approval decisions.

## Candidate structure

A normalized candidate contains:

- source: source type, HTTPS URL, capture timestamp and stable source record identifier.
- product: Persian name, brand, category and one or more variants.
- variants[]: unique SKU, size, color, explicit price amount/currency, independently verified inventory and media evidence.
- approvals[]: independent decisions for commercial, inventory, media_rights and catalog.

## Publication gates

| Gate | Required evidence | Failure behavior |
|---|---|---|
| Source provenance | HTTPS source URL, capture timestamp, stable source ID | BLOCKED |
| Product identity | Persian name, brand, category | BLOCKED |
| Variant identity | Unique SKU, size and color | BLOCKED |
| Price | Positive safe integer amount and ISO 4217 currency code | BLOCKED |
| Inventory | Non-negative quantity and independent verification no older than 24 hours by default | BLOCKED |
| Media integrity | /media/ path, SHA-256 digest | BLOCKED |
| Media rights | owned or licensed plus evidence reference | BLOCKED |
| Commercial approval | Actor and timestamp | PENDING / BLOCKED |
| Inventory approval | Actor and timestamp | PENDING / BLOCKED |
| Media-rights approval | Actor and timestamp | PENDING / BLOCKED |
| Catalogue approval | Actor and timestamp | PENDING / BLOCKED |

A source post stating “in stock” is not independent inventory evidence. Historical price and stock fields from an unverified source are not eligible to satisfy these gates.

## Evaluation result

- approved: every structural gate passes and all four approval decisions are approved with actor/timestamp evidence.
- pending_approval: structural gates pass but one or more required approvals are absent or pending.
- blocked: any structural gate fails, an approval is rejected, or approval evidence is invalid.

publishable is true only for approved.

## Implementation boundary

lib/catalog-approval.mjs contains the pure evaluator. lib/catalog-approval.d.mts defines its TypeScript contract. lib/catalog-approval.test.mjs is the executable acceptance suite.

This implementation is not yet connected to SQLite or the admin route. The next slice must add additive persistence, append-only decision history, server-side permission checks (catalog:update:any / catalog:publish), audit events and transaction-safe publication. The existing source review page remains read-only until those controls are implemented and verified.

## Test command

    npm run test
    npm run typecheck
    npm run lint
    npm run build
