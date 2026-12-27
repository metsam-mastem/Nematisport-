# Visual System Implementation — Nematisport

**Branch:** `feat/persian-visual-system-highpoly-mesh`  
**Baseline:** `main` at `f538d7612d51e80ffd2128bd8dfab8b42e09fcee`  
**Scope:** Persian visual tokens, reusable template gallery, progressive high-density WebGL2 fabric mesh.

## 1. Existing implementation retained

- Next.js 15, React 19 and TypeScript remain the application stack.
- The current Persian-first RTL / English LTR structure and font setup are retained.
- Existing design tokens, UI primitives, landing content, motion observer and shader-based fabric background remain in place.
- The existing order-intake and checkout contracts are not modified.
- No third-party 3D runtime or external AI service is added.

## 2. Persian visual tokens

The shared token file now exposes named semantic values for:
- Ink: `#0f1720`
- Paper: `#f7f4ee`
- Saffron: `#e8c547`
- Turquoise: `#0d9488`
- Lapis: `#1e3a5f`
- Pomegranate: `#a61b38`

Existing `--ns-*` tokens alias the palette so existing UI primitives continue to consume the same interface. The landing page's established palette is not replaced by a conflicting second theme.

## 3. Template gallery

Route: `/studio/templates`

The gallery uses reusable selection, category filtering, search, preview and workflow-inspection patterns informed by:
- Google AI Studio's template gallery, live preview and remix-oriented workflow.
- Google Flow's visual asset, scene and creative-production workflow.

The implementation is original and Nematisport-branded. It does not include Google or Gemini logos, names, generated assets, API calls or external service dependencies.

Initial template presets:
1. Apparel editorial presentation.
2. Sticker sheet and cutline layout.
3. Garment print preview.
4. Product 3D mesh presentation.

The current route is a template-selection and preview interface only. It does not claim to generate, export or persist finished artwork. That requires a separately specified rendering/export contract and approved product assets.

## 4. High-density mesh renderer

- Geometry generation is isolated in `lib/fabric-mesh.mjs`.
- Default storefront mesh: 144 × 144 cells, 21,025 vertices and 41,472 indexed triangles.
- Vertex positions, normals and UV coordinates use typed arrays; indices use 16-bit integers.
- Renderer uses native WebGL2; no Three.js dependency is introduced.
- The component is dynamically imported only inside the 3D template preview, with server-side rendering disabled. The main storefront landing bundle remains unchanged.
- Rendering is deferred until the canvas approaches the viewport.
- Device pixel ratio is capped at 1.25; animation pauses outside the viewport.
- Reduced-motion mode renders a static frame; Save-Data and unsupported browser paths use the existing visual fallback.
- The mesh is decorative. Product facts, forms, navigation and purchasing controls remain semantic HTML.

**Asset boundary:** this is a procedural high-density fabric surface, not a scanned or approved high-poly garment model. A real apparel mesh requires a source GLB/glTF/FBX asset, ownership/usage approval, polygon budget, texture budget and mobile acceptance. The renderer is not evidence that such a product model exists.

## 5. Performance and quality constraints

- Keep the first render independent of WebGL and 3D assets.
- Do not load a general-purpose 3D engine until a real model workflow justifies it.
- Preserve responsive layouts, keyboard operation, focus visibility and reduced-motion behavior.
- Keep visual templates independent of commerce and order state.
- Keep 3D scene failures from blocking catalogue, enquiry or checkout behavior.

## 6. Verification

Added tests:
- `lib/fabric-mesh.test.mjs`: mesh topology, finite attributes, normalized normals, anchored edges and safe index range.
- `lib/visual-system-contract.test.mjs`: palette contract, lazy renderer integration and template route contract.

Required CI evidence before merge:
- Focused and full unit tests.
- Typecheck and lint.
- Production build.
- Mobile RTL/LTR route smoke test.
- WebGL2 supported/unsupported and context-loss checks.
- Reduced-motion and Save-Data checks.

No local test, browser, device or production run is claimed by this document. Pending checks must remain NOT RUN until CI or equivalent evidence is available.
