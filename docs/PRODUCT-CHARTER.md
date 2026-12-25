# Nematisport — Product Charter

**Status:** Canonical product definition  
**Decision:** Online web platform + native Android application

## 1. Product definition

Nematisport is an online commerce and business-operations platform for sportswear and combat-sports apparel, custom garment production, garment decoration, and commercial printing. It connects customers and business staff through one governed platform for discovery, enquiries, quotations, orders, production, quality control, delivery and after-sales follow-up.

## 2. Product surfaces

| Surface | Audience | Responsibility |
|---|---|---|
| Website / Web App | Public visitors, customers, staff and administrators | Public storefront, customer journeys and role-based business workspace |
| Android App | Customers and authorized staff | Native mobile access to the same online services and business records |
| Backend platform | Both clients | Identity, authorization, validation, business workflows, persistence, audit and integrations |

The Android app is a first-class native application. The existing PWA is not a substitute for it.

## 3. In-scope business territories

1. Brand, content, storefront and product discovery.
2. Product families, SKUs, size/color variants, pricing and approved availability.
3. Customer accounts, enquiries, CRM and quotation lifecycle.
4. Order acceptance, payment, fulfilment, returns and customer support.
5. Inventory, material lots, movements and reservations.
6. Apparel BOMs, work orders, routing, production batches and QC.
7. Garment decoration and commercial print jobs, including prepress and finishing.
8. Staff administration, role-based permissions, documents, reports and audit.
9. Governed creative assets and optional AI-assisted drafting.

## 4. Out of scope

- Running the production platform on a phone through Termux, proot, localhost or a local server.
- Local-only SQLite as the authoritative production database.
- Bundled local LLM inference as a production requirement.
- Offline-first/local-first product architecture.
- Desktop-native client as a separate product.
- Autonomous agents that can independently change prices, stock, orders, payments, customer records or production state.
- Experimental integrations that have no owner, acceptance criteria, security review or measurable product value.

Developer laptops may still use ordinary local development tooling; that is not a product deployment mode.

## 5. Product invariants

- Both clients use the same backend contracts and server-side business rules.
- The backend is the sole authority for price, stock, permissions, order state and payment state.
- Never trust client-supplied totals, role claims, inventory values or workflow transitions.
- Every consequential business transition records actor, timestamp, outcome and audit context.
- Unverified product, price, stock, capability, certification and lead-time claims remain unpublished.
- AI output is a draft until a named human approves it.
- Core browsing, account, enquiry, quotation, order and operations flows must work when AI providers are unavailable.

## 6. Definition of done

A product capability is done only when:
- Its user journey and business rules are documented.
- API and data contracts are versioned and validated.
- Authorization and abuse controls are enforced server-side.
- Web and Android clients implement the same accepted behavior.
- Automated tests cover unit, integration and E2E behavior.
- Failure, retry, duplicate submission and recovery paths are tested.
- Observability, support ownership and release/rollback steps exist.
- Evidence is linked to the change; a green build alone is insufficient.
