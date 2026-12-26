# Nemati Access Map

## User navigation
/ → /portal → /login → /account

- Public visitors may browse the public storefront and open the portal index.
- Sign-in will be delegated to the selected OIDC provider.
- The customer account exposes only resources owned by the authenticated subject.

## Staff navigation
/portal → /login → /manager

Managers receive explicit scope bindings such as sportswear, garment-print, or large-format-print. A manager only sees and mutates records in those scopes.

## Administrator navigation
/portal → /login → /admin

Only a global administrator may enter the administrator console. The admin role is not self-service and must be assigned through a separately protected bootstrap/provisioning process with audit evidence.

## Permission flow
Browser link → Server session validation → Role binding → Permission → Resource ownership/scope → Action → Audit event

A missing or invalid session redirects to /login. An authenticated principal without the required permission receives /forbidden (or HTTP 403 for APIs). A valid session never implies global access.

## Planned domain links
- Customer ↔ Orders ↔ Payments ↔ Inquiries
- Manager ↔ Division ↔ Orders ↔ Production ↔ Inventory ↔ Reports
- Admin ↔ Users ↔ Role bindings ↔ Permissions ↔ Settings ↔ Audit
- Shared identity ↔ Web client and Android client

## Must not
- Do not expose an admin URL as a secret or treat obscurity as security.
- Do not accept role/scope changes from client payloads.
- Do not use a shared access code as a substitute for individual identity.
- Do not let a manager cross scope boundaries.
- Do not deploy the portals as production-ready before OIDC, persistence, revocation and audit integrations are complete.
