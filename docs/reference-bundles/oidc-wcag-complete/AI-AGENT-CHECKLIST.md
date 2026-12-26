# AI Agent Checklist — OIDC + WCAG Bundle

## Before identity changes
- Read `docs/SECURITY-IDENTITY-ARCHITECTURE.md` and this bundle's security gap notes.
- Preserve PKCE S256, state, nonce, issuer validation and one-time transaction consumption.
- Never link identities by email.
- Never grant administrator role through browser-facing APIs.
- Keep secrets out of Git, logs and client bundles.

## Before UI changes
- Read the WCAG findings and current component/layout implementations.
- Preserve keyboard operation, visible focus, semantic labels and RTL/LTR behavior.
- Do not communicate status by color alone.
- Prefer existing repository components over proposed duplicate components.
- Add confirmation for destructive actions with focus containment and restoration.

## When closing gaps
- Update issue/register status only with test output, screenshots, staging evidence or linked operational records.
- SEC-02 requires verified ingress topology and spoofing/multi-instance tests.
- SEC-03 requires all protected route adapters, OIDC staging, MFA/step-up and recovery policy evidence.
- QA-01 requires automated axe, keyboard-only and representative assistive-technology evidence.

## Never claim
- Production-ready identity without successful staging evidence.
- WCAG AA without automated and manual evidence.
- Deployment success from a green CI run alone.
- Payment readiness while payment routes remain disabled/fail-closed.
