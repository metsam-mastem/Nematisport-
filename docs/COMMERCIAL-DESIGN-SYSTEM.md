# Nematisport Commercial Design System v1

**Status:** UI foundation; not a production-commerce completion claim.

## Principles
- Persian-first RTL; English LTR remains a first-class layout.
- Mobile-first, accessible controls, visible keyboard focus and reduced-motion support.
- Reusable visual language for commerce and service workflows.
- No invented prices, stock, lead times or capabilities.

## Palette
- Brand ink: #0f1720; paper: #f7f4ee; elevated paper: #fffcf7.
- Primary accent: #e8c547.
- Supporting turquoise: #0d9488; lapis: #1e3a5f; pomegranate: #c2410c.
- Semantic states: success/turquoise, warning/lime, error/rose, info/lapis.

## Typography and layout
- Persian: Vazirmatn Variable and Estedad Variable.
- English: Roboto; code: system monospace.
- Spacing and radius use CSS custom properties in styles/design-tokens.css.
- Prefer domain-specific reusable layout primitives; do not retain unused workspace-specific shells.

## Component inventory
- UI: Button, Card, CardHeader, CardBody, CardFooter, Badge, Input, Textarea.
- Commerce: ProductCard (display-only; requires caller-supplied product data).

## Must / must not
- MUST preserve RTL/LTR semantics, keyboard access, focus visibility and reduced motion.
- MUST source price and stock from reviewed catalogue data.
- MUST keep Telegram references as evidence, not proof of current price or availability.
- MUST keep checkout as purchase request until inventory reservation and order lifecycle are implemented and tested.
- MUST NOT add payment claims, live stock, admin controls or production workflow based on presentation components alone.

## Import boundaries
- Design tokens and primitives are imported by app/layout.tsx.
- Existing app/globals.css is retained; no broad visual refactor is performed in this foundation change.
