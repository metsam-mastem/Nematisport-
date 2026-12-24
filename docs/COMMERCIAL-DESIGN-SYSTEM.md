# Nematisport Commercial Design System v1

**Status:** Foundation imported from the supplied commercial foundation + phase 2 archives.  
**Scope:** UI foundations only; no catalogue, inventory, order, or payment behavior is introduced.

## Principles
- Persian-first RTL; English LTR remains a first-class layout.
- Mobile-first, accessible controls, visible keyboard focus, and reduced-motion support.
- Reusable visual language for commerce and a separate creative/studio workspace.
- No invented prices, stock, lead times, or capabilities.

## Palette
- Brand ink: `#0f1720`; paper: `#f7f4ee`; elevated paper: `#fffcf7`.
- Primary accent: Persian performance lime `#e8c547`.
- Supporting turquoise: `#0d9488`; lapis: `#1e3a5f`; pomegranate: `#c2410c`.
- Semantic states: success/turquoise, warning/lime, error/rose, info/lapis.

## Typography and layout
- Persian body: Vazirmatn Variable; Persian display: Estedad Variable.
- English: Roboto; code: DM Mono/system monospace.
- Spacing and radius use CSS custom properties in `styles/design-tokens.css`.
- Studio uses left rail + central canvas + optional inspector; mobile rail is a slide-in panel.

## Component inventory
- UI: Button, Card, CardHeader, CardBody, CardFooter, Badge, Input, Textarea.
- Studio: StudioShell with optional functional rail tabs.
- Commerce: ProductCard (display-only; requires caller-supplied product data).

## Must / must not
- MUST preserve RTL/LTR semantics, keyboard access, focus visibility, and reduced motion.
- MUST source price and stock from reviewed catalogue data.
- MUST keep Telegram references as evidence, not proof of current price or availability.
- MUST keep checkout as purchase request until inventory reservation and order lifecycle are implemented and tested.
- MUST NOT add payment claims, live stock, admin controls, or production workflow based on presentation components alone.

## Import boundaries
- Design tokens and primitives are imported by `app/layout.tsx`.
- Existing `app/globals.css` is retained; no broad visual refactor is performed in this foundation change.
- ProductCard and StudioShell are reusable but are not silently wired into existing routes.
