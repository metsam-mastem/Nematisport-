# Nematisport Platform

Persian-first bilingual commerce platform for sports/combat apparel manufacturing and commercial printing.

## Product configuration
- Brand: Nematisport
- Primary market: Iran
- Languages: Persian (default, RTL) and English (LTR)
- Commerce paths: retail, wholesale and custom orders
- Business units: apparel manufacturing and printing services
- Hosting: Vercel Production; Railway configured as an alternate target
- Stack: Next.js 15, React 19, TypeScript, PostgreSQL/Supabase

## Implemented capabilities
- Responsive Persian-first landing page and English route.
- Bilingual collections, catalogue and product detail routes for source-backed catalogue references 35–44.
- Self-hosted Persian and English typography; reduced-motion and WebGL fallback behavior.
- Custom apparel, printing and wholesale inquiry intake with server-side validation and Supabase persistence adapter.
- Commerce/payment backend foundation: order lifecycle primitives, inventory reservation/release, idempotency, rate limits and Zarinpal sandbox adapter.
- Bilingual AI Studio with provider integrations, readiness reporting, bounded read-only catalogue/service/order tools, Markdown export and browser-native PDF output.
- Railway Node 22/Nixpacks deployment configuration and operating guide.
- Release artifact pipeline is proposed in PR #19; it is not part of main until merged and executed successfully.

## Not yet production-ready
- Current live catalogue prices and stock are not verified; do not infer them from historical posts.
- Customer cart and checkout UI are incomplete.
- Admin identity/RBAC and operational administration are incomplete.
- Payment production onboarding and live merchant credentials are not configured; Zarinpal sandbox remains enabled.
- Shipping, refund reconciliation, invoice and notification workflows are incomplete.
- Current production acceptance for Supabase-backed enquiry, checkout and payment is not recorded.
- Railway project exists, but service deployment is blocked until Railway's GitHub App is authorized for this repository.
- Firebase AI Logic code exists as an optional provider path; do not treat Firebase Auth/App Check as configured or operational without runtime verification.

## Development
```bash
npm install
npm run dev
npm run test
npm run typecheck
npm run build
```

## Delivery and release
See [Delivery and Artifact Engineering](docs/DELIVERY-ARTIFACTS.md) and [Railway Deployment](docs/RAILWAY_DEPLOYMENT.md). Release evidence must include the source commit, CI result, software bill of materials, delivery manifest, checksums, deployment ID and smoke-test results.

## Operational constraints
- Never commit API keys, service-role credentials, merchant secrets, private keys or customer data.
- Keep service-role credentials server-side only.
- Keep payment sandbox mode enabled until merchant approval and a successful end-to-end sandbox test.
- Do not advertise equipment, in-house capacity, verified stock, prices, certifications or delivery dates without evidence.
- Preserve order-time price snapshots and financial audit history.
- Require tests and evidence for production changes.
