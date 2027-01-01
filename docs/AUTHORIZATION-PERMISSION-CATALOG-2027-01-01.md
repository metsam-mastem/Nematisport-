# Authorization Permission Catalog

Date: 2027-01-01
Status: Implemented catalog baseline; dynamic role administration is not yet implemented.

## Scope

The permission catalog is the single source of truth for permission identifiers and the current built-in role grants. It separates the meaning of a permission from the identity provider and from the UI that will eventually administer roles.

Implementation:
- `lib/permission-catalog.mjs`: immutable permission definitions and built-in role-to-permission mapping.
- `lib/identity-access.mjs`: existing authorization checks now consume the centralized role mapping.
- `lib/permission-catalog.test.mjs`: catalog invariants, grant compatibility, immutability and deny-by-default tests.

## Permission definition

Each permission has:
- `key`: stable machine-readable identifier.
- `area`: business or technical resource domain.
- `action`: permitted operation.
- `scope`: `self`, `scope`, or `global`.
- `sensitivity`: `standard`, `personal`, `financial`, or `critical`.

## Current built-in grants

The existing `customer`, `manager`, and `admin` grants are preserved. This change does not broaden any existing role.

## Finance permissions

Finance permissions are registered but intentionally unassigned. They are not implicitly granted to any existing role, including administrator. Explicit role provisioning and server-side enforcement must exist before financial operations are exposed.

The catalog reserves separate capabilities for:
- chart of accounts and account administration;
- journal read/create/post/reverse;
- payment read/create/approve;
- bank reconciliation read/manage;
- accounting period read/close;
- finance report read;
- finance audit read.

## Required next implementation stage

1. Add persistent custom-role definitions and role-permission assignments.
2. Add transactional grant/revoke operations with actor revalidation and audit events.
3. Add permission assignment validation against this catalog.
4. Add scope-aware assignments and prohibit self-escalation.
5. Add role administration APIs with server-side authorization and same-origin protections.
6. Add administrator UI only after the API and persistence layer are verified.
7. Add SQLite/PostgreSQL schema parity and migration tests before enabling multi-instance operation.

## Security invariants

- Unknown permissions and roles fail closed.
- Existing built-in role grants remain unchanged.
- Finance permissions remain unassigned by default.
- Authorization remains server-side and must be checked on every protected request.
- Client-side visibility is not an authorization boundary.
- Privilege changes must invalidate affected sessions or force server-side re-evaluation.
- Sensitive role and permission changes must be auditable.

## Evidence and status

- Catalog module and tests added to the feature branch.
- Existing authorization module refactored to import the catalog.
- Full CI previously passed on commit `e02220715445ec03f0c0b0a0726ea70957e25b5a`; this predates the catalog implementation and is not evidence that the new code passes CI.
- A fresh CI run for the catalog commits is not yet visible. Status: NOT RUN.
