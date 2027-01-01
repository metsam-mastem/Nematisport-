export type PermissionScope = "self" | "scope" | "global";
export type PermissionSensitivity = "standard" | "personal" | "financial" | "critical";
export interface PermissionDefinition {
 key: string;
 area: string;
 action: string;
 scope: PermissionScope;
 sensitivity: PermissionSensitivity;
}
export const PERMISSION_CATALOG: readonly PermissionDefinition[];
export const ROLE_PERMISSIONS: Readonly<Record<"customer"|"manager"|"admin", readonly string[]>>;
export function isKnownPermission(permission: string): boolean;
export function getPermissionsForRole(role: string): readonly string[];
