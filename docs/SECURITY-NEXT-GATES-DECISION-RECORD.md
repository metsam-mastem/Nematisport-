# Security Next-Gates — Implementation Decision Record

**Date:** 2027-01-01  
**Status:** Research-backed design; implementation and deployment evidence pending.  
**Related:** Issues #83 and #101; PRs #112, #157, #159.

## Executive decision

Do not change production trust assumptions until the active ingress and provider are confirmed. Keep the current safe-but-coarse single-instance limiter rather than trusting caller-supplied forwarding headers. Keep the application single-instance while SQLite remains the system of record.

Execution order:
1. Verify the real runtime, ingress, origin exposure and provider header contract.
2. Add ingress-level protection and tests against the selected topology.
3. Choose a distributed limiter only after the actual runtime/data plane is selected.
4. Qualify OIDC against a real staging provider.
5. Implement provider-backed MFA/step-up, then recovery consistent with NIST SP 800-63B-4.

## 1. SEC-02 — trusted ingress and rate limiting

### Verified repository state
- Public inquiry and checkout-request endpoints use a coarse fixed single-instance rate-limit key.
- The app intentionally does not derive client identity from arbitrary `X-Forwarded-For`, `Forwarded` or `X-Real-IP`.
- SQLite limiter state is local and is not globally consistent across instances.
- The deployment direction is provider-portable/hybrid; no active production ingress/provider has been evidenced.
- Keep one app instance while SQLite is the system of record.

### Decision
**First line: edge/WAF limiting at the confirmed ingress.** Configure route-specific limits for public inquiry and checkout-request paths, plus authentication-sensitive paths once the provider/runtime is selected. Use edge counters and challenge/block behavior where available. This is a first layer, not a substitute for application business limits.

**Second line: application-level limits.** Until a shared backend is selected, keep only the current explicitly temporary single-instance fallback. If multi-instance runtime is approved, use a shared atomic counter (for example Redis with an atomic script or a provider-native limiter); PostgreSQL atomic counters are also viable if PostgreSQL becomes the system of record. Do not introduce Redis solely to make the architecture look distributed.

### Client-IP trust contract
- Never parse arbitrary caller-supplied forwarding chains in route handlers.
- Accept client IP only through a provider-documented trusted interface or a network boundary that overwrites inbound forwarding headers.
- Block public direct-origin access, or ensure bypass traffic receives no trusted-client-IP treatment.
- If the provider supplies a canonical client-IP header, document exactly which proxy injects/overwrites it and test forged inbound copies.
- If a chain must be interpreted, trust only known proxy addresses and process from the nearest hop outward. A fixed hop count is unsafe where routes have variable path lengths.
- If topology cannot be proven, use edge limiting and a coarse app fallback rather than pretending a spoofable header is authoritative.

### Required verification matrix
| Test | Expected result |
|---|---|
| Forged `X-Forwarded-For` | Effective identity remains ingress-established; forged value ignored |
| Forged `Forwarded` / `X-Real-IP` | No route-level trust |
| Missing client-IP header | Safe fallback; no crash or accidental trust |
| Direct-origin request | Blocked or treated as untrusted |
| Proxy re-origin/header overwrite | Verified against actual provider behavior |
| Concurrent burst | Atomic counter; no race bypass |
| Two application instances | Shared limiter makes consistent decisions |
| Shared NAT/false positives | Thresholds, observability and support override documented |
| Rate-limit response | Stable 429 contract, retry guidance, no sensitive diagnostics |

Issue #83 stays OPEN until actual ingress is selected, direct-origin exposure is tested, spoofed-header cases pass in staging, and concurrency/multi-instance behavior is evidenced. Do not change application client-IP extraction before then.

## 2. SEC-03 — OIDC staging qualification

The repository has an OIDC web implementation, identity mapping and opaque server-side sessions. The 13 protected customer/manager/admin route-adapter tests are now complete, but this is not live federation evidence.

Use RFC 9700 as the security baseline:
- Use transaction-specific PKCE with `S256`; bind the verifier to the initiating browser transaction.
- Validate one-time state and OIDC nonce, and do not use tokens until ID-token validation succeeds.
- Validate issuer, audience, signature, expiry and registered redirect URI.
- For multi-issuer clients, use the authorization-response issuer (`iss`) or another RFC 9700-approved mix-up defense.
- Reject callback replay and mismatched transaction data.
- Keep provider secrets in the selected host secret manager, never in Git or client bundles.

Staging evidence must include successful login, state/nonce mismatch, issuer/audience mismatch, PKCE failure, callback replay, session expiry/revocation, logout and suspended-account denial. Run it against a real provider registration and actual staging ingress.

## 3. MFA / step-up

Prefer the OpenID Provider's native MFA and phishing-resistant authenticators where available. A logged-in session alone is not proof of recent MFA.

- Define an assurance policy for administrator role changes/suspension and high-impact manager operations.
- Request appropriate authentication context using provider-supported `acr_values` or equivalent.
- Validate returned `acr` / `amr` claims against an explicit allow-list and the provider's documented semantics.
- Bind successful step-up to a short-lived server-side session property with issue/expiry time and protected action class.
- Require fresh step-up for high-impact actions; fail closed if claims are absent, stale or not understood.
- Audit action, actor, assurance category and timestamp; never log raw tokens or authenticator secrets.
- Test timeout, replay, revocation, provider outage, downgrade and role-change paths.

Prefer WebAuthn/FIDO2 or other phishing-resistant authenticators where supported. TOTP may be a fallback only after threat/usability review; SMS should not be the preferred high-assurance factor. Final policy must match service risk and provider capabilities.

## 4. Account recovery

Use the OpenID Provider's recovery process when it owns the authenticators. Do not create a local password-reset or email-only magic-link route that bypasses the provider.

If Nematisport later owns recovery for an application-bound authenticator, follow NIST SP 800-63B-4:
- Support one or more documented classes: saved recovery codes, issued recovery codes, recovery contacts or repeated identity proofing.
- Saved recovery codes should contain at least 64 bits of approved randomness; store only a verifier/hash, make each code single-use, and support controlled replacement.
- Notify the subscriber after recovery and recovery-code replacement.
- Revoke existing sessions and require binding a new authenticator.
- Apply risk-based delays and support review for high-impact accounts; document exceptions and dual-control requirements.
- Never link accounts by matching email, telephone or display name.

Do not ship recovery until abuse cases, expiry, replay prevention, notification delivery, audit, support procedures and staging evidence are complete.

## 5. Execution backlog
| Order | Work item | Exit evidence |
|---:|---|---|
| 1 | Confirm runtime, ingress, public origin and direct-origin reachability | Provider/network evidence; no guessed topology |
| 2 | Select edge limiter for public paths | Config, threshold rationale, 429/observability tests |
| 3 | Verify canonical client-IP interface and header overwrite | Forged-header and direct-origin tests |
| 4 | Decide shared limiter backend only if multiple instances are approved | Backend decision, atomicity and load tests |
| 5 | Run OIDC staging matrix against a real OP | Redacted evidence bundle |
| 6 | Implement OP-backed step-up for privileged actions | Unit, route and real-provider tests |
| 7 | Approve recovery policy and implement only if app-owned recovery is needed | Threat review, NIST mapping, replay/notification tests |
| 8 | Qualify native Android Authorization Code + PKCE separately | Native callback and secure-storage tests |

## 6. Must / must not
**Must:** keep SEC-02/SEC-03 open until evidence is attached; preserve the 13/13 route suite as CI gate; keep payments disabled; record actual provider, region, ingress, origin and DB topology before tuning IP controls.

**Must not:** trust all forwarded headers; assume any hosting provider or VPS is active without evidence; horizontally scale SQLite and call its limiter distributed; treat login as proof of recent MFA; add email-only recovery or email-based identity linking; claim production readiness from build/static/route tests alone.

## 7. Research references
1. [RFC 9700 — OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700.html) — PKCE, transaction binding, CSRF and mix-up protections.
2. [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) — phishing resistance, authenticator management and recovery.
3. [NIST Implementation Resources — Account Recovery](https://pages.nist.gov/800-63-4-Implementation-Resources/account-recovery/index.html) — recovery methods and abuse risks.
4. [Express — Proxies and client identity](https://expressjs.com/en/guide/behind-proxies/) — trusted proxy topology and spoofing risks.
5. [MDN — X-Forwarded-For security considerations](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Forwarded-For) — unsafe use when direct-origin access or untrusted proxies exist.
6. [Cloudflare — Security Architecture / Rate Limiting](https://developers.cloudflare.com/reference-architecture/architectures/security/) — one possible edge/WAF pattern, not a provider selection for this project.

These references inform the design; they do not prove that the project has deployed or configured any referenced service.
