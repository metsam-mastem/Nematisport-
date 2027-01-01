const define = (key, area, action, scope, sensitivity = "standard") => Object.freeze({
  key, area, action, scope, sensitivity
});

export const PERMISSION_CATALOG = Object.freeze([
  define("account:read:self", "account", "read", "self"),
  define("account:update:self", "account", "update", "self"),
  define("account:read:any", "account", "read", "global", "personal"),
  define("account:update:any", "account", "update", "global", "personal"),
  define("account:suspend", "account", "suspend", "global", "critical"),
  define("portal:manager:view", "portal", "view", "scope"),
  define("portal:admin:view", "portal", "view", "global", "critical"),
  define("portal:customer-support:view", "portal", "view", "global"),
  define("orders:create", "orders", "create", "self"),
  define("orders:read:self", "orders", "read", "self"),
  define("orders:read:scope", "orders", "read", "scope"),
  define("orders:update:scope", "orders", "update", "scope"),
  define("orders:read:any", "orders", "read", "global"),
  define("orders:update:any", "orders", "update", "global"),
  define("orders:refund:request", "orders", "refund-request", "global", "financial"),
  define("inquiries:create:self", "inquiries", "create", "self"),
  define("inquiries:read:scope", "inquiries", "read", "scope"),
  define("inquiries:update:scope", "inquiries", "update", "scope"),
  define("inquiries:read:any", "inquiries", "read", "global"),
  define("inquiries:update:any", "inquiries", "update", "global"),
  define("catalog:read:scope", "catalog", "read", "scope"),
  define("catalog:update:scope", "catalog", "update", "scope"),
  define("catalog:read:any", "catalog", "read", "global"),
  define("catalog:create", "catalog", "create", "global"),
  define("catalog:update:any", "catalog", "update", "global"),
  define("catalog:publish", "catalog", "publish", "global"),
  define("production:read:scope", "production", "read", "scope"),
  define("production:update:scope", "production", "update", "scope"),
  define("production:read:any", "production", "read", "global"),
  define("production:update:any", "production", "update", "global"),
  define("staff:read:scope", "staff", "read", "scope"),
  define("staff:read:any", "staff", "read", "global", "personal"),
  define("staff:manage", "staff", "manage", "global", "personal"),
  define("roles:read", "authorization", "read", "global", "critical"),
  define("roles:assign", "authorization", "assign", "global", "critical"),
  define("roles:revoke", "authorization", "revoke", "global", "critical"),
  define("reports:read:scope", "reports", "read", "scope"),
  define("reports:read:any", "reports", "read", "global"),
  define("settings:read", "settings", "read", "global"),
  define("settings:update", "settings", "update", "global", "critical"),
  define("audit:read", "audit", "read", "global", "critical"),
  define("finance:accounts:read", "finance-accounts", "read", "global", "financial"),
  define("finance:accounts:manage", "finance-accounts", "manage", "global", "financial"),
  define("finance:journal:read", "finance-journal", "read", "global", "financial"),
  define("finance:journal:create", "finance-journal", "create", "global", "financial"),
  define("finance:journal:post", "finance-journal", "post", "global", "critical"),
  define("finance:journal:reverse", "finance-journal", "reverse", "global", "critical"),
  define("finance:payments:read", "finance-payments", "read", "global", "financial"),
  define("finance:payments:create", "finance-payments", "create", "global", "financial"),
  define("finance:payments:approve", "finance-payments", "approve", "global", "critical"),
  define("finance:bank-reconciliation:read", "bank-reconciliation", "read", "global", "financial"),
  define("finance:bank-reconciliation:manage", "bank-reconciliation", "manage", "global", "critical"),
  define("finance:period:read", "finance-period", "read", "global", "financial"),
  define("finance:period:manage", "finance-period", "manage", "global", "financial"),
  define("finance:period:close", "finance-period", "close", "global", "critical"),
  define("finance:reports:read", "finance-reports", "read", "global", "financial"),
  define("finance:audit:read", "finance-audit", "read", "global", "critical")
]);

const BASE_ROLE_PERMISSIONS = {
  customer: [
    "account:read:self", "account:update:self", "orders:create",
    "orders:read:self", "inquiries:create:self"
  ],
  manager: [
    "portal:manager:view", "orders:read:scope", "orders:update:scope",
    "inquiries:read:scope", "inquiries:update:scope", "catalog:read:scope",
    "catalog:update:scope", "production:read:scope", "production:update:scope",
    "reports:read:scope", "staff:read:scope"
  ],
  admin: [
    "portal:admin:view", "portal:manager:view", "portal:customer-support:view",
    "account:read:any", "account:update:any", "account:suspend", "roles:read",
    "roles:assign", "roles:revoke", "orders:read:any", "orders:update:any",
    "orders:refund:request", "inquiries:read:any", "inquiries:update:any",
    "catalog:read:any", "catalog:create", "catalog:update:any", "catalog:publish",
    "production:read:any", "production:update:any", "staff:read:any", "staff:manage",
    "reports:read:any", "settings:read", "settings:update", "audit:read"
  ]
};

const catalogKeys = new Set(PERMISSION_CATALOG.map((permission) => permission.key));
for (const [role, permissions] of Object.entries(BASE_ROLE_PERMISSIONS)) {
  if (permissions.some((permission) => !catalogKeys.has(permission))) {
    throw new Error(`unknown_permission_in_role_definition:${role}`);
  }
}

export const ROLE_PERMISSIONS = Object.freeze(Object.fromEntries(
  Object.entries(BASE_ROLE_PERMISSIONS).map(([role, permissions]) => [
    role,
    Object.freeze([...permissions])
  ])
));

export const isKnownPermission = (permission) =>
  typeof permission === "string" && catalogKeys.has(permission);

export const getPermissionsForRole = (role) =>
  ROLE_PERMISSIONS[role] ?? Object.freeze([]);
