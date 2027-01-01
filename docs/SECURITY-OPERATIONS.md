# Security Operations

## Deployment prerequisites
- Follow the provisional [hybrid deployment architecture](HYBRID-DEPLOYMENT-ARCHITECTURE.md): previews and production runtime have distinct responsibilities; do not assume multiple active production instances.
- Terminate TLS at a controlled ingress.
- Verify that the hosting proxy overwrites forwarding headers and that direct-origin access is blocked.
- Do not trust caller-supplied client-IP headers.
- Replace the temporary shared rate-limit bucket with a trusted edge-managed or distributed per-client limiter before public launch.
- Do not trust caller-supplied forwarding headers. Select and document the active ingress, prove direct-origin restrictions and the provider's header-overwrite contract before deriving a client IP.
- Follow [Security Next-Gates Decision Record](SECURITY-NEXT-GATES-DECISION-RECORD.md) for the evidence matrix, OIDC staging, MFA/step-up and recovery gates.
- Keep secrets in the hosting secret manager.
- Verify security headers, session cookie flags, health endpoints and log redaction.

## Incident response
1. Record the report time, affected deployment, commit and observed impact.
2. Preserve relevant logs with credentials and personal data redacted.
3. Contain exposure without destroying evidence.
4. Rotate exposed credentials and revoke affected sessions where applicable.
5. Reproduce in an isolated environment.
6. Apply a reviewed fix with regression tests.
7. Verify the fix in staging and record residual risks.
8. Notify affected parties when legally or contractually required.

## Backup and recovery
- Take an integrity-verified backup before schema changes.
- Store backups encrypted and access-controlled.
- Test restoration into an isolated environment.
- Record checksums, restore duration, recovery point and application health.
- Do not claim recovery readiness until the intended hosting target has passed a restore drill.

## Release gate
A release requires passing CI, dependency/security analysis, staging checks, rollback evidence and owner approval. Payments remain disabled until callback signature verification, replay defense and reconciliation are qualified.
