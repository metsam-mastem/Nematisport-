# Nematisport MVP Implementation Plan

## Architecture boundaries
- catalog: products, categories, variants, attributes and media
- pricing: retail prices, wholesale tiers, quotations and order-time snapshots
- commerce: carts, orders, order items and checkout orchestration
- apparel: custom garment specifications and production orders
- printing: service catalogue, print specifications, artwork and print jobs
- inventory: warehouses, stock items, movements and reservations
- identity: authentication, roles and permissions
- payments: provider adapters, payment attempts, verification and reconciliation
- shipping: shipment records and tracking events
- operations: administration, audit events and reporting
- localization: Persian-first content, translations and locale-aware formatting

## Delivery sequence
### M1 — Storefront foundation
- [x] Persian-first responsive landing page
- [x] English landing route
- [x] Apparel and printing presentation
- [x] Custom-order process presentation
- [ ] Database-backed catalogue and product details

### M2 — Commerce
- [ ] Cart and checkout
- [ ] Retail and wholesale price rules
- [ ] Wholesale enquiry and quotation
- [ ] Customer account and order lifecycle

### M3 — Custom operations
- [ ] Artwork upload and validation
- [ ] Apparel specification form
- [ ] Print job specification form
- [ ] Production and print job tracking
- [ ] Inventory reservations and movements

### M4 — Administration and payments
- [ ] Admin authentication and RBAC
- [ ] Product and inventory management
- [ ] Payment adapter contract
- [ ] Domestic payment integration
- [ ] International payment integration subject to eligibility
- [ ] Invoice, shipping and notifications

### M5 — Verification and release
- [ ] Unit and integration tests
- [ ] Playwright critical-path tests
- [ ] Accessibility and responsive checks
- [ ] Security and RLS review
- [ ] Backup and restore validation
- [ ] Preview deployment acceptance

## Acceptance requirements
- Persian route defaults to RTL and Vazirmatn.
- English route uses LTR and Latin typography.
- Retail, wholesale and custom order paths remain distinct.
- Service availability is marked as in-house, outsourced or planned.
- Payment state is verified server-side.
- Financial and order changes are auditable.
- No secrets are committed to Git.
