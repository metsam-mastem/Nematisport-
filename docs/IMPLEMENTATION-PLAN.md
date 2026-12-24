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
- [x] Source-backed product detail routes and bilingual catalogue cards\n- [x] Collection index and collection detail routes\n- [ ] Database-backed catalogue administration and verified product data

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
- [x] Responsive Persian/English route layouts and reduced-motion fallbacks\n- [x] WebGL2 progressive enhancement with static fallback\n- [ ] Accessibility and responsive checks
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

## Immersive storefront extension (2026-12-24)
- [x] Persian performance palette: Persian turquoise, lapis, saffron, pomegranate and warm neutral surfaces.
- [x] Roboto (English), Vazirmatn (Persian body), Estedad (Persian display headings), all self-hosted.
- [x] Native-scroll kinetic section reveals and scroll progress indicator.
- [x] Lightweight WebGL2 procedural textile visual with low-power and reduced-motion fallback.
- [x] Source-backed product detail routes for codes 35–44.
- [x] Collection index/detail routes and bilingual portfolio empty-state routes.
- [ ] Verified portfolio assets and publication permissions.
- [ ] Actual 3D garment mesh and interactive garment customization.
- [ ] Cart, checkout UI, admin catalog and inventory controls.
- [ ] Live Gemini API credentials and voice conversation.
