# Proposed Code — Review and Disposition

The bundle's `proposed-code/` folder contains additive candidates. They were reviewed against the current repository and are not copied wholesale into runtime paths.

| Candidate | Repository comparison | Decision |
|---|---|---|
| `status-labels.mjs` + test | Equivalent `lib/status-labels.mjs` and test already exist | Do not duplicate |
| `commerce-chrome.tsx` | Existing cart chrome implementation exists | Verify current localized route coverage |
| `locale-document.tsx` | Root already mounts `components/document-locale` | Verify server-rendered lang/dir, avoid client-only fix as final |
| `skip-link.tsx` | Source assessment identifies a missing skip link | Integrate after checking every main landmark/layout |
| `confirm-dialog.tsx` | Admin suspend currently has no confirmation | Candidate only; supplied dialog lacks full focus trap/restoration |
| `csp-headers.snippet.ts` | Broad `unsafe-eval` and `unsafe-inline` remain in sample | Do not deploy directly; inventory violations and use Report-Only |
| `empty-state.tsx` | Reusable UI candidate | Integrate only where it reduces duplication |
| `status-badge.tsx` | Depends on existing status helper | Review visual/contrast and actual usage before adoption |
| `session-expiry-banner.tsx` | Needs authoritative verified session expiry prop | Do not infer expiry client-side |

## Important implementation cautions
- A modal with `role=alertdialog` is not automatically an accessible modal. It needs focus containment, focus restoration, labelled description, robust keyboard handling and background inertness.
- Do not set document language only after hydration if route layouts can render correct `lang` and `dir` on the server.
- Do not broaden CSP with unsafe directives as a quick fix.
- Do not duplicate helpers/components already maintained by the repository.
