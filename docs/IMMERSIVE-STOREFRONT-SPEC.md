# Immersive Storefront Experience Specification

## 1. Objective

Extend the existing Nematisport bilingual commerce MVP into a mobile-first, product-led storefront with progressive 3D presentation and motion-guided navigation. This specification is additive: it does not replace the Nematisport brand, the two operating units, or the current order-intake flow.

## 2. Product scope

### 2.1 Operating units
- **Sportswear manufacturing:** combat shorts, training apparel, teamwear, clubwear and custom garments.
- **Printing services:** garment decoration, textile printing, commercial print, packaging, labels, banners and promotional graphics.

Each unit retains its own service taxonomy, catalogue filters, enquiry type and operational-capability status. Do not imply that a machine, material, certification or production process is available in-house until verified.

### 2.2 Customer journeys
1. Retail customer: discover a product family → inspect product → select available variant → add to cart → checkout.
2. Wholesale buyer: browse collection → submit quantity and commercial requirements → receive follow-up.
3. Custom apparel buyer: submit garment, fabric, size, artwork and quantity specifications.
4. Print buyer: select print category → submit dimensions, substrate, finish, quantity and artwork.
5. Portfolio visitor: browse completed work → inspect project details → request a similar job.

## 3. Experience architecture

### 3.1 Motion model
- Preserve native document scrolling; do not hijack wheel, touch or keyboard scrolling.
- Use section-level reveal and restrained parallax, driven by IntersectionObserver and CSS transforms.
- Use scroll-linked CSS animation only behind feature detection.
- Disable non-essential motion when the reduced-motion preference is active.
- Keep navigation, forms, product selection and checkout usable without animation.

### 3.2 WebGL2 presentation
- Load the WebGL2 scene client-side and only when its container is near the viewport.
- Use WebGL2 capability detection and a static/CSS fallback when unavailable or context creation fails.
- Keep product information and purchase controls in semantic HTML; the canvas is decorative/presentational.
- Handle context loss and restore, resize, device pixel ratio caps and component unmount cleanup.
- Avoid shipping a large 3D engine until a real product model or visual asset justifies it.
- Initial scene target: lightweight garment/material showcase with controlled rotation and lighting; no fake product details.

### 3.3 Performance budgets (initial targets)
- Core catalogue and checkout must work without WebGL.
- Defer 3D code and assets; never block first contentful render on model downloads.
- Use compressed, dimensioned product imagery and responsive image variants.
- Respect Save-Data and reduced-motion preferences where available.
- Measure mobile performance before raising scene complexity; do not claim a score without a test report.

## 4. Route and content model

Proposed route groups:
- / and /en: localized storefront landing.
- /products/[slug] and /en/products/[slug]: product detail and variants.
- /collections/[slug] and /en/collections/[slug]: curated product families.
- /portfolio and /en/portfolio: completed work index.
- /portfolio/[slug] and /en/portfolio/[slug]: case-study detail.
- /services/printing and /en/services/printing: print service taxonomy and request flow.
- /custom-order and /en/custom-order: custom apparel/print intake.
- /wholesale and /en/wholesale: wholesale enquiry.

Content entities should be data-driven: Product, Variant, Collection, PortfolioProject, PrintService, CapabilityStatus and MediaAsset. Keep media provenance and approval status with each portfolio asset.

## 5. Design direction from supplied reference prompt

- Kinetic, editorial storefront rather than a generic template.
- Full-bleed product imagery with restrained technical overlays, clear typography and deliberate whitespace.
- Motion should communicate product form, material and collection transitions, not compete with purchasing tasks.
- Show separate apparel and print entry points while maintaining one coherent brand system.
- Keep Persian-first RTL and English LTR layouts structurally correct, not merely text-translated.

## 6. Accessibility and resilience

- Semantic headings, landmarks, labels and keyboard-operable controls.
- Visible focus states and sufficient contrast in both themes.
- No information encoded only by color, motion or 3D.
- Static fallback for WebGL2 unsupported devices, low-power mode, context loss and reduced-motion preference.
- Touch targets suitable for mobile use.
- Avoid autoplay audio and forced scroll snapping.

## 7. Implementation sequence

1. **Foundation:** route/content schemas, reusable media component, motion preference hook and capability-status model.
2. **Navigation:** collections and portfolio routes with static content and responsive layouts.
3. **Motion layer:** section reveal, scroll progress and kinetic transitions with native-scroll fallback.
4. **3D layer:** isolated WebGL2 hero/product viewer, lazy-loaded and progressively enhanced.
5. **Commerce integration:** product variants, stock/pricing source, cart and checkout.
6. **QA:** Persian/English, mobile viewport, keyboard, reduced motion, WebGL fallback, no-JS critical content, route smoke tests and production build.

## 8. Acceptance criteria

- Existing /, /en and /api/inquiries behavior remains intact.
- All new routes have real content states or explicit empty states; no dead navigation.
- WebGL2 failure does not break page layout or commerce interactions.
- Reduced-motion mode removes non-essential motion.
- RTL/LTR direction, punctuation and mixed-script text are verified on mobile.
- Portfolio claims and capability labels are evidence-backed.
- Tests, typecheck and build pass on the proposed branch before merge.
- No paid service, plan upgrade or production deployment without explicit approval.

## 9. Current implementation boundary

This document records the technical direction derived from the supplied prompt. It does not claim that WebGL2, kinetic scroll, portfolio routes, product detail routes or checkout have already been implemented. Existing MVP order-intake functionality remains the active implementation baseline.
