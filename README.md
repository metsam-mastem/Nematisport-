# Nematisport Platform

Persian-first bilingual commerce platform for sports/combat apparel manufacturing and commercial printing.

## Locked configuration
- Brand: Nematisport
- Primary market: Iran
- Languages: Persian (default, RTL) and English (LTR)
- Commerce: retail, wholesale and custom orders
- Business units: Apparel Manufacturing and Printing Services
- Payment: domestic and international adapters, subject to merchant eligibility
- Hosting target: Vercel
- Stack: Next.js, TypeScript, PostgreSQL/Supabase

## Implemented
- Responsive Persian-first landing page at `/`
- English landing route at `/en`
- Locally bundled Vazirmatn and Roboto font packages
- Apparel and printing business-unit presentation
- Product family catalogue presentation
- Custom-order workflow presentation
- Telegram contact integration
- Custom apparel / printing / wholesale enquiry form
- Server-side request validation and Supabase REST persistence adapter
- RLS-restricted SQL migration for public enquiry submission
- Native Node.js validation tests

## MVP modules
1. Product catalogue, variants and pricing
2. Retail cart and checkout
3. Wholesale enquiries and tier pricing
4. Custom apparel and print job requests
5. Admin authentication and role-based access
6. Inventory and order management
7. Payment adapter contract and provider verification
8. Shipping, invoices and notifications
9. Audit log and operational reporting

## Development
```bash
npm install
npm run dev
npm run typecheck
npm run build
```

## Operational constraints
- Do not advertise equipment or in-house services until capacity is verified.
- Do not activate payment providers before merchant eligibility, legal details and credentials are confirmed.
- Never commit secrets.
- Preserve order-time price snapshots and financial audit history.
- Require tests and evidence for production changes.

## Current status
Storefront source is committed. Database, authentication, checkout, admin workflows, provider integrations and production verification remain pending.
