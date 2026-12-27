# Native Client API Contract

**Document ID:** NMS-CLIENT-API-001  
**Version:** 0.1.0

## Base URL
- Production: HTTPS origin supplied by deployment configuration.
- Development: HTTP allowed only for loopback hosts.
- Do not accept credentials, path prefixes, query strings or fragments in the configured origin.

## Health probe
`GET /api/health`

Success:
```json
{ "status": "ok" }
```

Unavailable:
- HTTP 503
- `{"status":"unavailable"}`

The health probe is a readiness check, not an authentication or account API.

## Authentication status
No native bearer-token endpoint is currently implemented. Web OIDC routes create a browser session cookie. Native clients must not assume that browser login, cookie sharing or a web-only OIDC callback is supported.

## Future authenticated API requirements
- Authorization: Bearer <short-lived access token>
- Server-side issuer, audience, signature, expiry and revocation validation.
- Existing RBAC and ownership checks remain authoritative.
- Refresh-token rotation and replay detection.
- Stable error envelope with machine-readable code and request correlation ID.
- Explicit API versioning and OpenAPI schema validation.
