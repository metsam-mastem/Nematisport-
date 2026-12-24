# Commercial Gap Analysis — Nematisport

**Snapshot date:** 2026-12-24  
**Baseline:** commercial foundation archives, project roadmap, and security audit. This is a historical snapshot; verify current branch state before acting on any status.

## Delivered foundation
- Design tokens and reusable UI primitives.
- StudioShell and ProductCard presentation components.
- StoreCatalog and Studio client integration.
- Checkout presentation polish with request-only semantics.

## Remaining domain gaps
| Area | State at snapshot |
|---|---|
| Storefront RTL/LTR and accessibility | Foundation exists; full visual and accessibility audit remains |
| Verified catalogue administration | Open; Telegram material remains evidence-only |
| Lead and quotation lifecycle | Partial; enquiry and purchase request exist |
| Reservation, expiry and cancellation | Open; reservation endpoint remains disabled |
| Identity, admin and RBAC | Open; release blocker |
| Payment callbacks and reconciliation | Open; remain fail-closed |
| Manufacturing and print execution | Open |
| Backup/restore drill and observability | Open until verified by an actual drill |
| Signed release policy | Not started |

## Security and reliability gates
- Do not expose admin controls without authentication, authorization and audit.
- Do not treat Telegram content as verified price, stock or purchasable catalogue data.
- Do not claim inventory reservation or payment completion while the corresponding lifecycle is absent.
- Validate trusted-proxy configuration before relying on forwarded client IP headers.
- Commit a package lockfile before claiming deterministic dependency installation.
- Record a successful restore drill before closing OPS-01.

## Suggested order
1. Identity/RBAC foundation before admin catalogue editing.
2. Lockfile and deterministic CI install.
3. Request/quote state machine and tests.
4. Backup/restore drill and observability.
5. Manufacturing/print work orders and QC.
6. Payment integration only after callback security and reconciliation are proven.
