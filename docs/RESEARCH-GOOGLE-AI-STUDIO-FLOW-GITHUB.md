# Google AI Studio, Flow & GitHub Research

**Research date:** 2026-12-25  
**Scope:** Apply official Google product capabilities and selected public GitHub implementations to Nematisport. This is a research and architecture note, not an endorsement or a license to copy third-party code.

## 1. Executive decision

Use the tools as three separate workbenches:

| Workbench | Best role in Nematisport | Must not become |
|---|---|---|
| Google AI Studio Build | Rapid UI/prototype generation, agent experiments, structured model calls, code export and optional GitHub sync | The production source of truth or an automatic replacement for the local-first stack |
| Google Flow | Product photography concepts, campaign clips, scene continuity, video editing and creative asset iteration | A product-data source, proof of real stock/quality, or the commerce backend |
| GitHub | Canonical source, reviewed changes, issues, CI, provenance, release and rollback | A dumping ground for unreviewed generated files or secrets |

**Recommended workflow:** GitHub main remains canonical. Prototype in an isolated AI Studio workspace/branch; export or sync changes to a feature branch; review the diff, run repository CI and merge only through a PR. Keep Flow outputs as reviewed media assets with source/prompt/model/license metadata.

## 2. Google AI Studio: capabilities and useful patterns

Official Build Mode documentation describes prompt-to-app generation for:
- Full-stack web apps: React frontend and Node.js server runtime.
- Native Android apps: Kotlin and Jetpack Compose.
- App Gallery remix and GitHub import.
- Multi-file project-aware agent editing and live preview.
- Server-side secrets, npm packages, Firebase Firestore/Auth, and Workspace integrations.
- GitHub two-way sync, ZIP export, Cloud Run deployment and a conflict-resolution UI.

### 2.1 Template findings

The current official template gallery includes a particularly relevant **Editorial fashion store** starter (24 sample products, lookbook, search and checkout). Other useful starters include:
- Sales pipeline CRM with Kanban stages, forecasts and deal records.
- Client portal with milestones, approvals, files and invoices.
- Executive analytics dashboard with retention, funnels and reports.
- Subscription billing dashboard with invoices, plans and dunning.

These are valuable as UI/workflow references for storefront, CRM, approvals and dashboards. They are demo starters, not production-ready commerce or security systems; sample product facts and transaction flows must be replaced with verified Nematisport data and server-side business rules.

Useful broader gallery categories include ecommerce, SaaS/admin dashboards, small-business/service pages, portfolios and event pages.

### 2.2 AI Studio use cases for this repository

| Nematisport gap | AI Studio experiment | Acceptance gate before adoption |
|---|---|---|
| Storefront UX | Remix the Editorial fashion store, replace its lookbook/product presentation with sports/combat apparel collections | Product facts come from SQLite; variant and availability validation is server-side |
| Admin/catalogue UX | Generate product editor, variant matrix, media provenance and review queue | Existing SQLite schema remains authoritative; server-side validation and RBAC tests |
| CRM/quotation | Remix Sales pipeline CRM / Client portal patterns for enquiries, quote revisions and approvals | Quote data contract, consent, validation and audit trail |
| Operations dashboard | Prototype order, production and print-job dashboards | Values derive from database queries; no mock/demo values in production |
| AI assistant | Prototype function-calling tools for read-only catalogue and order lookups | Allowlist tools, role checks, bounded context, no autonomous price/stock mutation |
| Android UX | Prototype a native Kotlin/Compose shell only if a real native requirement appears | Compare maintenance cost with current installable PWA + Termux runtime |

### 2.3 Safe integration rules

- Import or connect only to a dedicated development branch/workspace first. Do not point an agent at `main` for unconstrained edits.
- Make a clean Git backup before linking or changing sync settings. Official documentation supports two-way sync; community support threads also document cases where a disconnected workspace cannot be re-linked to the old repository. Treat sync as a convenience, not a backup.
- Review every generated diff. Preserve existing route contracts, SQLite migrations, local-first behavior, and Termux scripts.
- Keep Gemini credentials server-side. Never place API keys in browser code, PWA bundles, committed environment files, screenshots or generated prompts.
- Do not let AI Studio silently introduce Firebase, Firestore, Cloud Run assumptions or paid services into the default local profile.
- Cloud Run is a possible optional hosted profile, not a drop-in replacement for this project's single-host SQLite/Termux profile. Any hosted profile needs an explicit database, storage, backup, networking and deployment design.
- Keep AI optional: checkout, catalogue, order state transitions and production must work when no model/API is available.

## 3. Google Flow: creative production system

Official Flow help documents the following creation modes:
- Text to Video.
- Frames to Video (start/end frames).
- Ingredients/References to Video for consistent products, people, objects and styles.
- Video-to-Video editing.
- Agent-assisted prompt iteration and multiple variations.
- Asset library, stacks/history, collections and saved frames.
- SceneBuilder to sequence, reorder, trim, preview and download clips.
- Model/plan-dependent video extension, editing and camera controls.

### 3.1 Proposed Nematisport campaign pipeline

1. **Verified product pack:** approved product photos, SKU, color/size facts, logo and rights record.
2. **Creative brief:** campaign objective, audience, platform, aspect ratio, duration, language, tone and prohibited claims.
3. **Ingredients:** use the real garment/product and approved brand assets as references; use plain or segmented backgrounds where practical.
4. **Shot generation:** create product close-ups, fabric/texture, fit/context and brand atmosphere as separate shots.
5. **Scene assembly:** arrange and trim clips in SceneBuilder; preserve original versions and prompts.
6. **Human review:** inspect logo, garment construction, print placement, colors, anatomy, text, claims and product fidelity.
7. **Publish package:** export approved media and a manifest linking each asset to product/campaign, source files, prompt, model, date, reviewer and usage rights.

AI-generated imagery must be labeled internally as generated/illustrative. It must not be used to claim a garment has a specific fabric, print method, certification, fit, color accuracy, stock status or production capability unless independently verified.

### 3.2 Mobile/desktop constraint

Google's current help says advanced SceneBuilder, camera position/motion and batch editing are desktop-only; Android supports simpler creation/editing flows, with availability varying by country, model and subscription. Use desktop for the full creative pipeline and mobile for lightweight review/iteration.

## 4. GitHub reference implementations reviewed

### 4.1 Craftplan — manufacturing workflow reference
Repository: https://github.com/puemos/craftplan  
License: **AGPL-3.0** (review obligations before incorporating or distributing modified/derived code).

Useful concepts confirmed in its README/docs/source:
- Versioned BOMs and nested material cost rollups.
- Labor steps and cost snapshots.
- Orders allocated to production batches.
- Explicit batch states: open → in progress → completed, or canceled.
- BOM snapshot frozen when batch opens.
- Material consumption at completion using FIFO/FEFO and traceable lots.
- Admin/staff/customer roles, policy authorization, import/export and search.

**Adopt as domain design, not as a direct code dependency:** BOM versioning, frozen work-order snapshots, production batch state machine, lot ledger, material/labor/overhead cost snapshot.

### 4.2 Terras ERP — inventory, permissions and print-layout reference
Repository: https://github.com/bryanadamg/terras-erp  
License: **MIT** (retain copyright/license notices if code is reused).

Source files inspected:
- `backend/app/services/stock_service.py`: variant-aware stock matching and inventory logic.
- `backend/app/api/auth.py`: login failure controls, refresh-token rotation and replay tracking.
- `backend/app/api/print_templates.py`: admin permission gate, editable print layouts, built-in defaults, reset behavior and audit logging.
- `backend/app/api/work_orders.py`: work-order and production routing patterns.

**Best fit:** the print-template architecture is directly relevant to job cards, invoices, packing slips, order labels, production sheets and banner/print estimates. Port the contract and behavior into TypeScript/SQLite; do not transplant its FastAPI/PostgreSQL assumptions wholesale.

### 4.3 ERP-TexTrac and Garment ERP — reference only
Repositories:
- https://github.com/Mohammed-Muzammil99/ERP-TexTrac
- https://github.com/Arshath0708/garment-erp

They describe garment production flows such as purchase order, fabric store, cutting, stitching, finishing, packing, QC, printing/embroidery and shipment. The repository trees inspected did not expose a clear root license for either project; TexTrac also contains database files in the repository tree. Do not copy their code or redistribute their data without a verified license and data review.

## 5. Mapping research to current Nematisport gaps

| Current gap / risk | Pattern to adopt | Concrete next implementation |
|---|---|---|
| Admin authentication and authorization not yet safe | Craftplan policy roles; Terras permission gates and refresh rotation | Server-enforced session + RBAC matrix + CSRF/origin policy + audit events |
| Catalogue data not reconciled | Product/variant master and reviewed import queue | Import staging → evidence review → approved SKU/variant → publish |
| Stock/order lifecycle incomplete | Craftplan batch lifecycle; Terras stock ledger/reservations | Explicit enquiry → quote → accepted order → reservation → expiry/release/cancel transitions |
| Manufacturing and print operations not modeled | BOM snapshots, work orders, routes, print templates | Separate apparel work order and print job, with shared customer/order identity |
| No robust document-template editor | Terras print-template contract | Versioned templates for quote, invoice, job card, QC, packing slip and labels |
| Dependency installation not reproducible | Deterministic lockfile and CI | Commit package lockfile and use `npm ci` in CI/release |
| Backup/restore not demonstrated | Tested recovery process | Automated backup + integrity verification + restore drill and evidence |
| Creative assets lack governed provenance | Flow asset stacks/history and collections | Campaign asset manifest, approval state, source/prompt/model/rights fields |

## 6. Proposed data and workflow boundaries

Keep these domains separate but linked by stable IDs:

- **Product:** product family, SKU, variant, size, color, material, media rights and publication state.
- **Quote:** customer request, custom specification, price validity, approval and revision history.
- **Order:** accepted commercial commitment, immutable line snapshots and status history.
- **Inventory:** material/finished-goods lots, movements, reservations and reconciliation.
- **Manufacturing:** BOM version, work order, routing, operation, batch, WIP and QC.
- **Print job:** print process, artwork/prepress version, substrate, dimensions, color profile, machine/vendor, run quantity, spoilage and QC.
- **Document template:** versioned layout definition, paper/size, data contract, permissions and audit history.
- **Media asset:** source, rights, generated/real flag, prompt, model, product/campaign link, reviewer and approval state.

Do not mix stock ledger movements with creative assets, or quote drafts with accepted orders. Every business transition needs an actor, timestamp, validation, authorization, audit event and idempotency strategy where retries are possible.

## 7. Immediate implementation order

1. **P5 — Secure Admin:** login/session/RBAC/audit, before exposing catalogue or order administration.
2. **P2 — Catalogue reconciliation:** resolve Telegram evidence, variant identity, current price/stock and media rights; keep uncertain records unpublished.
3. **P4 — Order state machine:** atomic reservations, expiry, cancellation and release; keep payment disabled until callback verification/reconciliation exists.
4. **P7 — Manufacturing + Print:** BOM/work orders/print jobs/QC and cost snapshots.
5. **P8 — Reliability:** lockfile/CI determinism, backup/restore drills, trusted proxy rate-limit identity and deployment verification.
6. **Creative pipeline:** Flow asset packs and templates after product identity and brand assets are approved.

## 8. Sources

### Google AI Studio
- Build Mode: https://ai.google.dev/gemini-api/docs/aistudio-build-mode
- Official starter templates: https://aistudio.google.com/templates
- Gemini platform Studio overview: https://docs.cloud.google.com/gemini/platform/studio
- Studio capabilities: https://docs.cloud.google.com/gemini/platform/studio/capabilities
- Function calling: https://docs.cloud.google.com/gemini/platform/models/tools/function-calling
- AI Studio App Gallery: https://aistudio.google.com/apps?source=showcase

### Google Flow
- Getting started: https://support.google.com/flow/answer/16353333
- Create videos and add references/frames: https://support.google.com/flow/answer/16353334
- Models and supported features: https://support.google.com/flow/answer/16352836
- Edit videos and build scenes: https://support.google.com/flow/answer/16935718
- Product updates: https://blog.google/innovation-and-ai/models-and-research/google-labs/flow-updates-february-2026/

### GitHub implementations
- Craftplan: https://github.com/puemos/craftplan
- Terras ERP: https://github.com/bryanadamg/terras-erp
- ERP-TexTrac: https://github.com/Mohammed-Muzammil99/ERP-TexTrac
- Garment ERP: https://github.com/Arshath0708/garment-erp

---
**Status:** Research complete for this pass; candidate implementations are not copied into Nematisport. Adoption requires a separate scoped PR, tests, license review and operational acceptance.