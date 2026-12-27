# Commercial Component Index — Nematisport

**Canonical branch:** main  
**Status:** Commercial UI and workflow foundation; not a production-completion claim.

## Component map
| Area | Source | Responsibility |
|---|---|---|
| Design tokens | styles/design-tokens.css | Color, typography, spacing and motion tokens |
| Storefront | app/, components/ | Public catalogue and product presentation |
| Order studio | app/studio, components/order-studio.tsx, lib/order-studio.mjs | Guided enquiry configuration, technical brief evaluation and request submission |
| Visual template gallery | app/studio/templates, components/studio/template-gallery.tsx | Searchable presets, category filters, preview and workflow inspection |
| 3D presentation | components/high-poly-fabric-mesh.tsx, lib/fabric-mesh.mjs | Lazy WebGL2 high-density fabric mesh; decorative preview only |
| UI primitives | styles/ui-primitives.css | Buttons, cards, badges and form controls |
| Commerce | app/api/, lib/ | Enquiries, purchase requests and transactional persistence |
| Delivery | .github/workflows/ | CI and release artifact generation |
| Governance | AGENTS.md, docs/ | Engineering controls and evidence |

## Integration rules
- Preserve existing reviewed implementations.
- Keep product and media provenance attached to catalogue data.
- Do not present unverified prices or stock as current.
- Keep purchase requests distinct from accepted orders and payment settlement.
- Require server-side authorization for administrative mutations.
- Treat order-studio completeness as input validation, not production feasibility or commercial approval.
- Treat procedural 3D fabric as a visual preview, not a scanned or approved garment model.
