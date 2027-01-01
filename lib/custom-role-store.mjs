import { randomUUID } from "node:crypto";
import { openLocalDatabase } from "./local-db.mjs";
import { PERMISSION_CATALOG } from "./permission-catalog.mjs";
import { authorizeAccess } from "./identity-access.mjs";

const catalog = new Map(PERMISSION_CATALOG.map((permission) => [permission.key, permission]));
const KEY = /^[a-z][a-z0-9-]{2,47}$/;
const MAX_NAME = 80;
const MAX_DESCRIPTION = 500;

function ensureSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS custom_roles (
      id TEXT PRIMARY KEY,
      role_key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','disabled')),
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS custom_role_permissions (
      role_id TEXT NOT NULL REFERENCES custom_roles(id) ON DELETE RESTRICT,
      permission_key TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY(role_id, permission_key)
    );
    CREATE TABLE IF NOT EXISTS identity_custom_role_assignments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES identity_users(id) ON DELETE RESTRICT,
      role_id TEXT NOT NULL REFERENCES custom_roles(id) ON DELETE RESTRICT,
      scope_id TEXT,
      granted_by TEXT NOT NULL,
      granted_at TEXT NOT NULL,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS custom_role_assignments_user_idx
      ON identity_custom_role_assignments(user_id, revoked_at);
    CREATE INDEX IF NOT EXISTS custom_role_assignments_role_idx
      ON identity_custom_role_assignments(role_id, revoked_at);
  `);
}

function audit(db, actorId, eventType, entityType, entityId, details = {}) {
  db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)")
    .run(randomUUID(), eventType, entityType, entityId,
      JSON.stringify({ actor_id: actorId, ...details }), new Date().toISOString());
}

function currentActor(db, candidate, requiredPermission = "roles:assign") {
  if (!candidate || typeof candidate.sub !== "string" || typeof candidate.sid !== "string") {
    throw new Error("forbidden");
  }
  const row = db.prepare(`
    SELECT s.id AS sid,s.user_id AS sub,s.created_at AS createdAt,s.expires_at AS expiresAt,u.status
    FROM identity_sessions s JOIN identity_users u ON u.id=s.user_id
    WHERE s.id=? AND s.user_id=? AND s.revoked_at IS NULL
  `).get(candidate.sid, candidate.sub);
  if (!row || row.status !== "active" || Date.parse(row.expiresAt) <= Date.now()) {
    throw new Error("forbidden");
  }
  const roleBindings = db.prepare(`
    SELECT role,scope_id AS scopeId FROM identity_role_bindings
    WHERE user_id=? AND revoked_at IS NULL ORDER BY granted_at
  `).all(row.sub);
  const session = {
    sub: row.sub,
    sid: row.sid,
    roleBindings,
    permissionGrants: readCustomRoleGrants(db, row.sub)
  };
  if (!authorizeAccess(session, requiredPermission)) throw new Error("forbidden");
  return session;
}

function readCustomRoleGrants(db, userId) {
  ensureSchema(db);
  const rows = db.prepare(`
    SELECT p.permission_key AS permissionKey,a.scope_id AS scopeId
    FROM identity_custom_role_assignments a
    JOIN custom_roles r ON r.id=a.role_id AND r.status='active'
    JOIN custom_role_permissions p ON p.role_id=r.id
    WHERE a.user_id=? AND a.revoked_at IS NULL
    ORDER BY p.permission_key,a.granted_at
  `).all(userId);
  return rows.map((row) => ({ permissionKey: row.permissionKey, scopeId: row.scopeId }));
}

export { readCustomRoleGrants };

function validateRoleInput(name, key, description) {
  if (typeof name !== "string" || !name.trim() || name.trim().length > MAX_NAME) {
    throw new Error("invalid_custom_role_name");
  }
  if (typeof key !== "string" || !KEY.test(key)) throw new Error("invalid_custom_role_key");
  if (description !== undefined && description !== null &&
      (typeof description !== "string" || description.length > MAX_DESCRIPTION)) {
    throw new Error("invalid_custom_role_description");
  }
}

function invalidateUserSessions(db, userId, actorId) {
  const now = new Date().toISOString();
  const result = db.prepare("UPDATE identity_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL")
    .run(now, userId);
  audit(db, actorId, "identity.sessions.revoked_all", "identity_user", userId, {
    count: Number(result.changes),
    reason: "custom_role_changed"
  });
}

function validatePermissionSet(permissionKeys) {
  if (!Array.isArray(permissionKeys) || permissionKeys.length > 100) {
    throw new Error("invalid_permission_set");
  }
  const unique = [...new Set(permissionKeys)];
  for (const key of unique) {
    const permission = catalog.get(key);
    if (!permission) throw new Error("unknown_permission");
    if (permission.sensitivity === "critical") {
      throw new Error("critical_permission_requires_approval");
    }
    if (permission.scope === "self") {
      throw new Error("self_scope_permission_not_assignable");
    }
  }
  const scopes = new Set(unique.map((key) => catalog.get(key).scope));
  if (scopes.size > 1) throw new Error("mixed_permission_scopes_not_supported");
  return unique;
}

export function createCustomRole(input, options = {}) {
  const { actorSession, name, key, description = null } = input ?? {};
  validateRoleInput(name, key, description);
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const actor = currentActor(db, actorSession);
    const existing = db.prepare("SELECT id FROM custom_roles WHERE role_key=?").get(key);
    if (existing) throw new Error("custom_role_key_exists");
    const id = randomUUID(), now = new Date().toISOString();
    db.prepare(`INSERT INTO custom_roles(id,role_key,name,description,status,created_by,created_at,updated_at)
      VALUES(?,?,?,?,'active',?,?,?)`).run(id, key, name.trim(), description?.trim() || null, actor.sub, now, now);
    audit(db, actor.sub, "authorization.custom_role.created", "custom_role", id, { role_key: key });
    db.exec("COMMIT");
    return { id, key, name: name.trim(), description: description?.trim() || null, status: "active" };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function listCustomRoles(input = {}, options = {}) {
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  currentActor(db, input.actorSession, "roles:read");
  const roles = db.prepare(`
    SELECT id,role_key AS key,name,description,status,created_at AS createdAt,updated_at AS updatedAt
    FROM custom_roles ORDER BY name,role_key
  `).all();
  const permissions = db.prepare(`
    SELECT role_id AS roleId,permission_key AS permissionKey
    FROM custom_role_permissions ORDER BY permission_key
  `).all();
  const byRole = new Map();
  for (const item of permissions) {
    if (!byRole.has(item.roleId)) byRole.set(item.roleId, []);
    byRole.get(item.roleId).push(item.permissionKey);
  }
  return roles.map((role) => ({ ...role, permissions: byRole.get(role.id) ?? [] }));
}

export function setCustomRolePermissions(input, options = {}) {
  const { actorSession, roleId, permissions } = input ?? {};
  if (typeof roleId !== "string" || !roleId) throw new Error("invalid_custom_role_id");
  const permissionKeys = validatePermissionSet(permissions);
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const actor = currentActor(db, actorSession);
    const role = db.prepare("SELECT id,status FROM custom_roles WHERE id=?").get(roleId);
    if (!role || role.status !== "active") throw new Error("custom_role_not_found");
    db.prepare("DELETE FROM custom_role_permissions WHERE role_id=?").run(roleId);
    const now = new Date().toISOString();
    const insert = db.prepare("INSERT INTO custom_role_permissions(role_id,permission_key,created_by,created_at) VALUES(?,?,?,?)");
    for (const key of permissionKeys) insert.run(roleId, key, actor.sub, now);
    const affected = db.prepare("SELECT DISTINCT user_id AS userId FROM identity_custom_role_assignments WHERE role_id=? AND revoked_at IS NULL").all(roleId);
    for (const item of affected) invalidateUserSessions(db, item.userId, actor.sub);
    audit(db, actor.sub, "authorization.custom_role.permissions_updated", "custom_role", roleId, {
      permission_keys: permissionKeys
    });
    db.exec("COMMIT");
    return { roleId, permissions: permissionKeys, affectedUsers: affected.length };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function assignCustomRoleToUser(input, options = {}) {
  const { actorSession, userId, roleId, scopeId = null } = input ?? {};
  if (typeof userId !== "string" || !userId || typeof roleId !== "string" || !roleId) {
    throw new Error("invalid_custom_role_assignment");
  }
  if (scopeId !== null && (typeof scopeId !== "string" || !scopeId.trim() || scopeId.length > 120)) {
    throw new Error("invalid_role_scope");
  }
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const actor = currentActor(db, actorSession);
    if (actor.sub === userId) throw new Error("self_role_assignment_forbidden");
    const target = db.prepare("SELECT id,status FROM identity_users WHERE id=?").get(userId);
    if (!target || target.status !== "active") throw new Error("identity_not_active");
    const role = db.prepare("SELECT id,status FROM custom_roles WHERE id=?").get(roleId);
    if (!role || role.status !== "active") throw new Error("custom_role_not_found");
    const permissions = db.prepare("SELECT permission_key FROM custom_role_permissions WHERE role_id=?").all(roleId)
      .map((row) => catalog.get(row.permission_key));
    if (!permissions.length) throw new Error("custom_role_has_no_permissions");
    const scopeType = permissions[0].scope;
    if (permissions.some((permission) => permission.scope !== scopeType)) {
      throw new Error("mixed_permission_scopes_not_supported");
    }
    if ((scopeType === "scope" && scopeId === null) || (scopeType === "global" && scopeId !== null)) {
      throw new Error("invalid_role_scope");
    }
    const existing = db.prepare(`
      SELECT id FROM identity_custom_role_assignments
      WHERE user_id=? AND role_id=? AND scope_id IS ? AND revoked_at IS NULL
    `).get(userId, roleId, scopeId);
    if (existing) {
      db.exec("COMMIT");
      return { id: existing.id, reused: true };
    }
    const id = randomUUID(), now = new Date().toISOString();
    db.prepare(`INSERT INTO identity_custom_role_assignments(id,user_id,role_id,scope_id,granted_by,granted_at)
      VALUES(?,?,?,?,?,?)`).run(id, userId, roleId, scopeId, actor.sub, now);
    invalidateUserSessions(db, userId, actor.sub);
    audit(db, actor.sub, "authorization.custom_role.assigned", "identity_user", userId, {
      role_id: roleId, scope_id: scopeId
    });
    db.exec("COMMIT");
    return { id, reused: false };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function revokeCustomRoleFromUser(input, options = {}) {
  const { actorSession, userId, roleId, scopeId = null } = input ?? {};
  const db = openLocalDatabase(options.filename);
  ensureSchema(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    const actor = currentActor(db, actorSession);
    if (actor.sub === userId) throw new Error("self_role_revocation_forbidden");
    const assignment = db.prepare(`
      SELECT id FROM identity_custom_role_assignments
      WHERE user_id=? AND role_id=? AND scope_id IS ? AND revoked_at IS NULL
    `).get(userId, roleId, scopeId);
    if (!assignment) {
      db.exec("COMMIT");
      return false;
    }
    const now = new Date().toISOString();
    db.prepare("UPDATE identity_custom_role_assignments SET revoked_at=? WHERE id=?").run(now, assignment.id);
    invalidateUserSessions(db, userId, actor.sub);
    audit(db, actor.sub, "authorization.custom_role.revoked", "identity_user", userId, {
      role_id: roleId, scope_id: scopeId
    });
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
