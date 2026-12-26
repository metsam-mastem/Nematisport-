# Project Context and Engineering Contract

## 1. Canonical facts
- Product: Nematisport.
- Product type: online commerce and business-operations platform.
- Official clients: website/web app and native Android app.
- Canonical source: this Git repository; main is authoritative.
- Domains: sports/combat apparel, custom garment production, garment decoration and commercial printing.
- Target backend: hosted HTTPS API, managed relational database (PostgreSQL target) and managed object storage.
- Language direction: Persian-first RTL and English LTR.

## 2. Mandatory rules
- Read this contract, Product Charter, Target Architecture and relevant domain documents before changing architecture.
- Distinguish current implementation, target architecture, proposal and verified completion.
- Use one shared API and business-rule source for web and Android.
- Add migrations and tests with every data-contract change.
- Preserve provenance and human approval for imported catalogue data and creative assets.
- Keep secrets server-side and out of Git, logs and client bundles.
- Use reviewed feature branches and pull requests; never silently rewrite main.
- Update documentation and E2E coverage when user-visible workflows change.

## 3. Prohibited assumptions
- Do not treat PWA installation as delivery of the native Android app.
- Do not treat SQLite as the final online multi-user database.
- Do not assume a payment provider, hosting vendor, identity provider or shipping provider has been selected unless an approved decision record says so.
- Do not label a prototype, generated screen, mock data or demo workflow as production functionality.
- Do not execute high-impact business actions without explicit human authorization.
- Do not delete legacy runtime code still required by the current application until its replacement is implemented, tested and deployed.

## 4. Change classification
Every significant change must state current behavior and evidence, target behavior, data/API impact, security/privacy impact, web impact, Android impact, migration/rollback, test evidence and open decisions with an owner.

## 5. Terminology
| Term | Meaning |
|---|---|
| Web App | Browser-based client of the online platform |
| Android App | Native Kotlin/Compose client |
| Backend | Server-side API and business services |
| Authoritative data | Data persisted and governed by the backend |
| PWA | Installable web experience; not a native APK |
| Human approval | Explicit decision by an authorized person before consequential action |

## 6. Documentation hygiene
- Do not duplicate product definitions across files; link to the Product Charter.
- Label superseded documents as historical or remove them if they only describe discarded experiments.
- Never leave obsolete deployment commands or environment variables in the primary onboarding path.
- Keep decisions short, dated and traceable.
