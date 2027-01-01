# Custom RBAC Implementation

Date: 2027-01-01
Status: Implemented in feature branch; CI verification pending.

## Implemented components

- `lib/custom-role-store.mjs`: SQLite persistence for custom roles, permission grants and user assignments.
- `lib/custom-role-store.test.mjs`: lifecycle, scope isolation, deny-by-default and session invalidation tests.
- `lib/identity-access.mjs`: evaluates custom permission grants with catalog scope semantics.
- `lib/identity-store.mjs`: resolves custom grants from persistent assignments into server-side identity sessions.
- `app/api/admin/roles/route.ts`: protected role listing and creation.
- `app/api/admin/roles/[roleId]/permissions/route.ts`: protected permission replacement.
- `app/api/admin/users/[userId]/custom-roles/[roleId]/route.ts`: protected assignment and revocation.
- `app/admin/roles/page.tsx` and `components/admin-role-manager.tsx`: administrator interface.
- Admin console navigation now links to role management.

## Persistence model

- `custom_roles`: stable role key, display name, description, active state and provenance.
- `custom_role_permissions`: role-to-permission relation, constrained to known catalog identifiers.
- `identity_custom_role_assignments`: user, role, optional scope, grant actor and revocation timestamp.

The role store is currently backed by the existing SQLite identity database. PostgreSQL identity persistence is not yet implemented; do not treat this feature as multi-instance ready.

## Security controls

- Every mutation revalidates the actor against the persisted active identity session.
- The actor must hold the existing `roles:assign` permission.
- Self-assignment and self-revocation are rejected.
- Unknown permissions are rejected.
- Critical permissions are not assignable through this workflow and require a separate approval path.
- A role may contain either global or scope-bound permissions, not a mixture.
- Scope-bound grants require a concrete scope identifier; global grants require a null scope.
- Role permission changes, assignment and revocation invalidate affected user sessions.
- Changes are recorded in `audit_events`.
- API mutations require same-origin requests and server-side authorization.
- Client-side visibility is not an authorization boundary.

## API contract

- `GET /api/admin/roles`
- `POST /api/admin/roles`
- `PUT /api/admin/roles/{roleId}/permissions`
- `POST /api/admin/users/{userId}/custom-roles/{roleId}`
- `DELETE /api/admin/users/{userId}/custom-roles/{roleId}`

## Explicit limitations

- Critical permissions, including journal posting, journal reversal, payment approval and period close, cannot yet be granted.
- Multi-approver authorization for critical grants is not implemented.
- Role disabling and archival are not exposed yet.
- PostgreSQL identity-store parity is not implemented.
- Full browser-level verification has not yet been performed.

## Verification

New automated tests were added. The repository CI, typecheck, lint, production build and route integration suite must run against the resulting branch head before this implementation is marked PASS.
