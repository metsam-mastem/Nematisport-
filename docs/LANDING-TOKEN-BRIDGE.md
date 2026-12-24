# Landing ↔ Design Tokens

## Purpose
Migrate the existing landing page incrementally. Preserve its current layout and copy while new commercial components consume shared design tokens.

## Import order
Confirm the actual paths and current CSS dependencies before changing `app/layout.tsx`. The intended order is:

```ts
import "../styles/design-tokens.css";
import "./globals.css";
import "../styles/ui-primitives.css";
```

## Migration rules
- Keep the existing landing styles; do not perform a big-bang rewrite.
- Replace hard-coded colors only in scoped, reviewed changes.
- Preserve Persian RTL and English LTR behavior.
- Keep visible focus states and reduced-motion behavior.
- Do not invent prices, stock, lead times, production capacity or product claims.
- Verify contrast and responsive behavior after each change.

## Important
This is a migration guide, not proof that every landing section already consumes the tokens. Confirm actual imports and rendered pages before marking the bridge complete.
