# Commercial package import record — 2026-12-25

## Source packages
- nematisport-commercial-foundation.tar.gz — SHA-256: d60cd46468358e7a9f9de30b043bfc70209a91ea3c0245bf44f84cfbb9342087.
- nematisport-commercial-phase2.tar.gz — SHA-256: 2cac37bcb9120dadf40070f48faac3399bcf01792bb11b87dd9e41bcc35e44a9.

Both archives were inspected before import. No absolute or parent-traversal paths were found. Existing reviewed files were not overwritten with older archive snapshots.

## Imported foundation
- styles/design-tokens.css
- styles/ui-primitives.css
- components/ui/{button,badge,card,input,index}.tsx
- components/product-card.tsx
- docs/COMMERCIAL-DESIGN-SYSTEM.md

## Adaptations and safeguards
- Added global stylesheet imports without replacing existing globals.css.
- Input IDs use React useId to avoid collisions when repeated labels appear.
- Product stock status is independent of price presence.
- ProductCard accepts only safe same-origin relative href overrides.
- ProductCard is presentation-only and does not persist or mutate catalogue data.
- Unused workspace-specific UI shell was removed during the subsystem cleanup; generic commerce primitives remain.

## Validation boundary
Archive integrity and source inspection were performed during the original import. This record does not claim that runtime routes or commercial workflows are complete. Current CI evidence is required for TypeScript, lint and production build validation.
