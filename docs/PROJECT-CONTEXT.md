# Project Context & Engineering Contract

**Purpose:** Keep future contributors and AI coding assistants aligned with the actual product. This document is a binding context contract, not an implementation wish list.

## 1. Canonical facts

- Product name: Nematisport.
- Product type: online commerce and business-operations platform.
- Official clients: website/web app and native Android app.
- Canonical source: this Git repository; `main` is authoritative.
- Product domains: sports/combat apparel, custom garment production, garment decoration and commercial printing.
- Target backend: hosted HTTPS API, managed relational database (PostgreSQL target), managed object storage.
- Language direction: Persian-first RTL and English LTR.

## 2. Mandatory rules

- Read this contract, Product Charter, Target Architecture and relevant domain docs before changing architecture.
- Treat repository code as current implementation evidence, not proof that its architecture is still approved.
- Distinguish current state, target state, proposal and verified completion in every document and PR.
- Use one shared API and business-rule source for web and Android.
- Add migrations and tests with every data-contract change.
- Preserve provenance and human approval for imported catalogue data and AI-generated assets.
- Keep secrets server-side and out of Git, logs, prompts and client bundles.
- Use reviewed feature branches and pull requests; never silently rewrite `main`.
- Update documentation and E2E coverage when user-visible workflows change.

## 3. Prohibited assumptions

- Do not reintroduce Termux, proot, localhost hosting, local-only deployment or local-first product requirements.
- Do not treat PWA installation as delivery of the native Android app.
- Do not treat SQLite as the final online multi-user database.
- Do not assume a payment provider, hosting vendor, identity provider, shipping provider or AI vendor has been selected unless an approved decision record says so.
- Do not label a prototype, generated screen, mock data or demo workflow as production functionality.
- Do not let an AI agent approve its own output or execute high-impact business actions without explicit human authorization.
- Do not delete legacy runtime code still required by the current application until its replacement is implemented, tested and deployed.

## 4. Change classification

Every significant change must state:
1. Current behavior and evidence.
2. Target behavior.
3. Data/API impact.
4. Security and privacy impact.
5. Web impact.
6. Android impact.
7. Migration and rollback.
8. Unit/integration/E2E evidence.
9. Open decisions and owner.

## 5. Terminology

| Term | Meaning |
|---|---|
| Web App | Browser-based client of the online platform |
| Android App | Native Kotlin/Compose client |
| Backend | Server-side API and business services |
| Authoritative data | Data persisted and governed by the backend |
| PWA | Installable web experience; not a native APK |
| AI assistant | Model-backed feature that drafts or explains |
| Agent | Software that selects and invokes explicitly permitted tools |
| Agentic workflow | Multi-step orchestration with bounded permissions, state and oversight |
| Human approval | Explicit decision by an authorized person before consequential action |

## 6. Documentation hygiene

- Do not duplicate product definitions across files; link to the Product Charter.
- Label superseded documents as historical or remove them if they only describe discarded experiments.
- Never leave old deployment commands or environment variables in the primary onboarding path.
- Keep decisions short, dated and traceable.
