# UI, dashboard and auth audit supplement — 2026-12-26

**Source:** `Nematisport-UI-Auth-Dashboard-Review.zip`  
**Assessment type:** static App Router page/component review. Live browser/device acceptance was explicitly **NOT RUN** (QA-01 remains NOT RUN).

## Surface map recorded by the review

| Surface | Routes | Access |
|---|---|---|
| Landing / store / collections / product detail | `/`, `/en`, `/store`, `/en/store`, collections and product routes | Public |
| Checkout | `/checkout`, `/en/checkout` | Public purchase-request flow |
| Login | `/login` | OIDC entry |
| Portal gateway | `/portal` | Role-filtered |
| Customer account | `/account` | Customer |
| Manager workspace | `/manager` | Scoped manager |
| Admin surfaces | `/admin`, `/admin/users`, `/admin/audit` | Admin |
| Denial / payment result | `/forbidden`, `/payment/result` | Public/denial surface; payments remain disabled |

## Strengths

- OIDC-only login; no local password or demo account.
- Clear Persian login error taxonomy.
- Portal cards and navigation are role-filtered, with server-side authorization rechecked.
- Logout is a POST action.
- Customer data is filtered by `session.sub`; manager data by assigned scopes.
- Admin elevation is not available through browser controls.
- Design tokens support reduced motion.

## Main findings from the static audit

| ID | Priority | Finding |
|---|---|---|
| UI-A01 | Medium | Login `next` validation on the page is weaker than server `safeReturnPath`; align them |
| UI-A02 | Medium | No visible session-expiry / idle warning |
| UI-A03 | Medium | No MFA / step-up UI; blocked by backend SEC-03 |
| UI-C01 | Medium | Customer lists lack bounded pagination |
| UI-C02 | Medium | Customer account displays raw English status codes |
| UI-M01 | Medium | Manager workflow success triggers full-page reload |
| UI-M02 | Medium | Manager lists lack search/filter/date range |
| UI-D01/D02 | Medium | Admin placeholders lack roadmap links; user table capped without search |
| UI-D03 | Low | Suspend action lacks confirmation dialog |
| UI-S01 | Medium | Root document is always RTL; English routes inherit RTL |
| UI-S02 | Medium | Cart chrome is global and appears on non-commerce portal/admin surfaces |
| UI-S04/S05 | Medium | Loading and accessibility acceptance need more complete QA |

## Mandatory authorization contract

1. Navigation visibility is not authorization; every protected page and API must re-check.
2. Customer ownership comes from `session.sub`, never browser input.
3. Manager data remains filtered by assigned `scopeId` values.
4. Admin elevation never comes from browser controls.
5. UI improvements must not weaken server authorization.

## Prioritized implementation candidates

- **P0:** shared Persian status labels; align login return-path validation with `safeReturnPath`; make document `lang` and `dir` locale-aware.
- **P1:** scope cart UI to commerce surfaces; confirm destructive suspend action; first-login empty-state guidance; session-expiry UX after backend support.
- **P2:** replace full reload with App Router refresh; search/pagination and status/date filters; shared `EmptyState` and `StatusBadge`.
- **P3:** loading skeletons and full keyboard/screen-reader review.

## Limitations

This is an imported static audit. Findings must be checked against current main before implementation because the source bundle is a dated snapshot. The audit is not proof of live browser behavior or a completed accessibility test.
