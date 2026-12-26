export type NematiRole = "customer" | "manager" | "admin";
export interface RoleBinding { role: NematiRole; scopeId: string | null }
export interface SessionPayload {
  iss: string; aud: string; sub: string; sid: string;
  iat: number; exp: number; roleBindings: RoleBinding[];
}
export interface VerifiedIdentity { subject: string; roleBindings: RoleBinding[] }
export interface AccessContext { ownerId?: string; scopeId?: string }
export const SESSION_COOKIE: string;
export const SESSION_AUDIENCE: string;
export const SESSION_ISSUER: string;
export const ROLE_PERMISSIONS: Readonly<Record<NematiRole, readonly string[]>>;
export function issueSessionToken(identity: VerifiedIdentity, secret: string, options?: { now?: number; ttlSeconds?: number }): string;
export function verifySessionToken(token: string | null | undefined, secret: string, options?: { now?: number }): SessionPayload | null;
export function parseCookie(header: string | null | undefined, name?: string): string | null;
export function authorizeAccess(session: SessionPayload | null | undefined, permission: string, context?: AccessContext): boolean;
export function getRoleNames(session: SessionPayload | null | undefined): NematiRole[];
export function canEnterPortal(session: SessionPayload | null | undefined, portal: "account" | "manager" | "admin"): boolean;
