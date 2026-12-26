# OIDC / Security Gap Specifications

Source bundle: `Nematisport-OIDC-WCAG-Complete-Bundle.zip` (2026-12-26). This file preserves the core requirements; statuses below are repository disposition, not claims that the capabilities are implemented.

## MFA / Step-up — NOT IMPLEMENTED
Apply to manager privileged mutations and administrator role/suspension/settings actions.
- Prefer OP-native MFA and validated ACR/AMR claims when supported.
- Bind successful step-up to a short-lived server-side session property.
- Deny high-impact mutation without a valid step-up window.
- Audit successful privileged actions with step-up evidence.
- Test expiry and exercise the real OP MFA flow in staging.
- Any schema change must be additive and migration-tested.

## Account recovery — POLICY / OPERATIONS GAP
- Delegate password and MFA recovery to the OpenID Provider where possible.
- Never link accounts by matching email.
- Never add local password reset or magic-link login that bypasses the OP.
- Exceptional binding changes require offline identity verification and dual control.
- Document a support path for provider outages or repeated login failures.

## RP-Initiated Logout — OPTIONAL, NOT IMPLEMENTED
- Local session revocation and cookie clearing must always succeed independently.
- Redirect to OP end-session only when discovery advertises it.
- Validate a pre-registered post-logout redirect.
- Do not persist ID tokens merely to support logout hints without a separate threat/storage review.

## Live OIDC staging — NOT RUN
Evidence checklist:
- Exact HTTPS callback registered with the OP.
- Secrets loaded only from host secret manager.
- Successful login creates internal user, external identity and session records.
- State mismatch and callback replay fail without creating a session.
- Logout revokes the local session; suspended users cannot reuse old cookies.
- Manager scopes take effect after re-authentication.
- First-admin bootstrap is executed once through trusted shell.
- Logs contain no tokens, cookies or raw session secrets.
- MFA evidence is attached when the feature is implemented.

## SEC-02 trusted ingress / rate limiting — BLOCKED
Current documented behavior uses a shared single-instance SQLite bucket and intentionally does not trust arbitrary forwarding headers.
Required before per-client IP trust:
1. Confirm the active hosting ingress and its header-overwrite contract.
2. Block direct-origin access.
3. Derive client address only from the documented trusted proxy boundary.
4. Prefer edge/WAF limiting plus application-level route limits.
5. Test spoofed Forwarded/X-Forwarded-For/X-Real-IP, missing headers, direct-origin bypass, concurrency and multi-instance consistency.

## Form autocomplete
- Full name: `name`
- Phone: `tel`
- Email: `email`
- Address: `street-address`
- Do not add autocomplete to internal manager notes.

## Cart scoping
Keep cart controls out of portal/account/manager/admin/login surfaces. Verify the existing implementation across localized paths; do not mount a duplicate provider or chrome component solely from the proposed snippet.
