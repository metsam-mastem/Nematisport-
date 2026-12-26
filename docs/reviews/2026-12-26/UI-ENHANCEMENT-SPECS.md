# UI Enhancement Specifications — imported 2026-12-26

These specifications were supplied in the UI/Auth/Dashboard review package. They are implementation candidates and must be reconciled with current source before use.

## E1 — Shared status label map (P0)

Create a pure shared helper mapping known workflow/account states to Persian labels. Unknown values must safely fall back to the original code; empty input should produce a neutral unknown label. Add unit tests and use it in the customer account.

## E2 — Locale-aware document direction (P0)

English routes under `/en` must render `lang="en"` and `dir="ltr"`; Persian routes remain `lang="fa-IR"` and `dir="rtl"`. The supplied review describes a nested-layout option and a pragmatic client document-update option. Verify App Router constraints and live DOM behavior before choosing.

## E3 — Scope cart chrome to commerce routes (P1)

Move cart providers/drawer/button into a commerce shell or hide them on identity/portal routes (`/portal`, `/account`, `/manager`, `/admin`, `/login`, `/forbidden`). Prefer a narrow wrapper over a broad layout rewrite.

## E4 — Manager workflow refresh (P2)

Replace `window.location.reload()` with App Router `router.refresh()` after successful mutations. Preserve error handling and disabled-reason behavior; add focused tests where practical.

## E5 — Admin suspend confirmation (P1)

Require an explicit inline confirmation before the suspend API mutation. Explain that active sessions are revoked. Preserve self-action restrictions.

## E6 — First-login empty state (P1)

When all customer request/order/inquiry lists are empty, show a short welcome and useful routes to the store and inquiry flow. Do not invent account data.

## E7 — Shared EmptyState and StatusBadge (P2)

Add reusable components with accessible labels and shared status mapping. Adopt incrementally across account, manager and admin tables.

## E8 — Login return-path alignment (P0)

Use the same safe return-path rules as the server helper. Reject absolute URLs, protocol-relative paths, and control characters. The browser remains untrusted; server validation is authoritative.

## Suggested order

E1 → E8 → E2 → E3 → E5 → E6 → E4 → E7.

## Acceptance

- Branch from latest main.
- Preserve all server-side authorization and ownership/scope rules.
- Add behavior-focused tests.
- Run the repository's required tests, typecheck, lint and build.
- Verify Persian and English behavior in a real browser before claiming locale QA complete.
