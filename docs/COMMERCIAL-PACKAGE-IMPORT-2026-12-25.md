# Commercial package import record — 2026-12-25

## Source packages
- `nematisport-commercial-foundation.tar.gz` — SHA-256: `d60cd46468358e7a9f9de30b043bfc70209a91ea3c0245bf44f84cfbb9342087`.
- `nematisport-commercial-phase2.tar.gz` — SHA-256: `2cac37bcb9120dadf40070f48faac3399bcf01792bb11b87dd9e41bcc35e44a9`.

Both archives were inspected before import. No absolute or parent-traversal paths were found. Phase 2 contains the foundation files again; the shared Button, design-token stylesheet, and design-system document were byte-identical. Phase 2 contains the expanded UI stylesheet and additional components.

## Imported
- `styles/design-tokens.css`
- `styles/ui-primitives.css` (phase-2 extension, with mobile rail visibility corrected)
- `components/ui/{button,badge,card,input,index}.tsx`
- `components/studio/studio-shell.tsx`
- `components/product-card.tsx`
- `docs/COMMERCIAL-DESIGN-SYSTEM.md`

## Adaptations and safeguards
- Added global stylesheet imports without replacing the existing `globals.css`.
- Mobile Studio rail explicitly remains displayed while closed/open state is controlled by its transform.
- Studio rail tabs are interactive only when caller supplies tab content; removed inert settings/tool buttons from the original shell.
- Input IDs use React `useId` to avoid collisions when repeated labels appear.
- Product stock status is independent of price presence; the original incorrectly required a price before showing “in stock”.
- ProductCard accepts only safe same-origin relative `href` overrides; it does not persist or mutate catalogue data.
- ProductCard and StudioShell are not yet connected to production pages. No sample product data was published.
- The package's manual apply instructions were not copied verbatim because the changes are applied through this branch and those instructions would become stale.

## Validation boundary
Source inspection and archive integrity checks completed. A repository CI run is required for TypeScript, lint, and production build validation. This import does not claim that runtime routes or commercial workflows are complete.
