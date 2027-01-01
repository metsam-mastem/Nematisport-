import type { IdentitySession } from "./identity-store.mjs";
export interface CustomRole {
 id: string;
 key: string;
 name: string;
 description: string | null;
 status: "active" | "disabled";
}
export interface CustomRolePermissionGrant {
 permissionKey: string;
 scopeId: string | null;
}
export function readCustomRoleGrants(db: unknown, userId: string): CustomRolePermissionGrant[];
export function createCustomRole(input: {actorSession: IdentitySession; name: string; key: string; description?: string | null}, options?: {filename?: string}): CustomRole;
export function listCustomRoles(input: {actorSession: IdentitySession}, options?: {filename?: string}): Array<CustomRole & {permissions: string[]}>;
export function setCustomRolePermissions(input: {actorSession: IdentitySession; roleId: string; permissions: string[]}, options?: {filename?: string}): {roleId: string; permissions: string[]; affectedUsers: number};
export function assignCustomRoleToUser(input: {actorSession: IdentitySession; userId: string; roleId: string; scopeId?: string | null}, options?: {filename?: string}): {id: string; reused: boolean};
export function revokeCustomRoleFromUser(input: {actorSession: IdentitySession; userId: string; roleId: string; scopeId?: string | null}, options?: {filename?: string}): boolean;
