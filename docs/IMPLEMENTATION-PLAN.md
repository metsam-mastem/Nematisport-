# Nematisport Implementation Plan

## Architecture boundaries
- catalog: products, categories, variants, attributes and media
- pricing: retail prices, wholesale tiers, quotations and order-time snapshots
- commerce: carts, orders, order items and checkout orchestration
- apparel: custom garment specifications and production orders
- printing: service catalogue, print specifications, artwork and print jobs
- inventory: warehouses, stock items, movements and reservations
- identity: local operator authentication, roles and permissions
- payments: provider adapters, payment attempts, verification and reconciliation
- shipping: shipment records and tracking events
- operations: administration, audit events and reporting
- localization: Persian-first content, translations and locale-aware formatting
- local-runtime: SQLite persistence, PWA shell, Termux runtime and local inference

## Current implementation
- [x] Persian-first responsive landing page and English route
- [x] Product and collection presentation
- [x] SQLite persistence adapter and schema
- [x] Local enquiry submission and persistent rate limiting
- [x] Transactional order creation and stock reservation
- [x] Local llama.cpp Studio API adapter
- [x] Termux model/runtime installer scripts
- [x] PWA manifest and static-asset service worker
- [ ] Local product administration and verified product/variant import
- [ ] Local authentication and role-based access
- [ ] Database backup/restore interface
- [ ] Native Android APK wrapper
- [ ] Public payment callback adapter and sandbox verification
- [ ] End-to-end mobile acceptance and performance verification

## Acceptance requirements
- Persian route defaults to RTL and Vazirmatn.
- English route uses LTR and Latin typography.
- Prices and inventory are never inferred from unverified catalogue drafts.
- Order totals are calculated from server-side SQLite records.
- Order creation and inventory reservation are atomic.
- Offline inference sends no prompts to external AI providers.
- Local database and model weights are excluded from Git.
- No payment is marked paid without server-side provider verification.
