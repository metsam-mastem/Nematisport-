# Nematisport — Product Charter

**Status:** Approved product direction  
**Decision:** Hosted web platform + separate native Android application

## 1. Product definition
Nematisport is an online commerce and business-operations platform for sportswear and combat-sports apparel, custom garment production, garment decoration and commercial printing. It connects customers and business staff through one governed platform for discovery, enquiries, quotations, orders, production, quality control, delivery and after-sales follow-up.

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
9. Governed creative assets and business documentation.

## 4. Out of scope
- Local-only or device-hosted production deployment.
- SQLite as the authoritative multi-user production database.
- Desktop-native client as a separate product.
- Autonomous software that can independently change prices, stock, orders, payments, customer records or production state.
- Experimental integrations without an owner, acceptance criteria, security review or measurable product value.

Developer workstations may use ordinary local development tooling; that is not a product deployment mode.

## 5. Product invariants
- Both clients use the same backend contracts and server-side business rules.
- The backend is the sole authority for price, stock, permissions, order state and payment state.
- Never trust client-supplied totals, role claims, inventory values or workflow transitions.
- Every consequential business transition records actor, timestamp, outcome and audit context.
- Unverified product, price, stock, capability, certification and lead-time claims remain unpublished.
- Core browsing, account, enquiry, quotation, order and operations flows must work independently of optional external services.

## 6. Definition of done
A capability is done only when its journey and business rules are documented, API/data contracts are validated, authorization is enforced server-side, web and Android behavior is aligned, automated tests cover critical paths, failure/retry/recovery are tested, operational ownership exists and evidence is linked to the change.
