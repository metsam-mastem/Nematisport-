import test from "node:test";
import assert from "node:assert/strict";
import {
  PERMISSION_CATALOG,
  ROLE_PERMISSIONS,
  getPermissionsForRole,
  isKnownPermission
} from "./permission-catalog.mjs";
import { authorizeAccess } from "./identity-access.mjs";

test("permission catalog keys are unique and structurally complete", () => {
  const keys = PERMISSION_CATALOG.map(({ key }) => key);
  assert.equal(new Set(keys).size, keys.length);
  for (const permission of PERMISSION_CATALOG) {
    assert.ok(permission.area);
    assert.ok(permission.action);
    assert.ok(["self", "scope", "global"].includes(permission.scope));
    assert.ok(["standard", "personal", "financial", "critical"].includes(permission.sensitivity));
  }
});

test("every baseline role grant references a catalog permission", () => {
  for (const permissions of Object.values(ROLE_PERMISSIONS)) {
    for (const permission of permissions) assert.equal(isKnownPermission(permission), true);
  }
});

test("existing baseline role grants remain unchanged", () => {
  assert.deepEqual(getPermissionsForRole("customer"), [
    "account:read:self", "account:update:self", "orders:create",
    "orders:read:self", "inquiries:create:self"
  ]);
  assert.ok(getPermissionsForRole("manager").includes("staff:read:scope"));
  assert.ok(getPermissionsForRole("admin").includes("roles:assign"));
});

test("finance permissions are catalogued but not implicitly granted", () => {
  assert.equal(isKnownPermission("finance:journal:post"), true);
  assert.equal(getPermissionsForRole("customer").includes("finance:journal:post"), false);
  assert.equal(getPermissionsForRole("manager").includes("finance:journal:post"), false);
  assert.equal(getPermissionsForRole("admin").includes("finance:journal:post"), false);
});

test("unknown roles and permissions fail closed", () => {
  assert.deepEqual(getPermissionsForRole("unknown-role"), []);
  assert.equal(isKnownPermission("finance:root:all"), false);
});

test("catalog and baseline role grants are immutable", () => {
  assert.equal(Object.isFrozen(PERMISSION_CATALOG), true);
  assert.equal(Object.isFrozen(ROLE_PERMISSIONS), true);
  assert.equal(Object.isFrozen(ROLE_PERMISSIONS.admin), true);
});

test("authorization enforces catalog grants and scope boundaries", () => {
  const manager = {
    sub: "manager-1",
    roleBindings: [{ role: "manager", scopeId: "sportswear" }]
  };
  const admin = {
    sub: "admin-1",
    roleBindings: [{ role: "admin", scopeId: null }]
  };
  assert.equal(authorizeAccess(manager, "orders:read:scope", { scopeId: "sportswear" }), true);
  assert.equal(authorizeAccess(manager, "orders:read:scope", { scopeId: "print" }), false);
  assert.equal(authorizeAccess(manager, "finance:journal:read"), false);
  assert.equal(authorizeAccess(admin, "finance:journal:read"), false);
  assert.equal(authorizeAccess(admin, "unknown:permission"), false);
});
