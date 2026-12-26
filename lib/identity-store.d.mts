export interface IdentityRoleBinding { role: "customer" | "manager" | "admin"; scopeId: string | null }
export interface IdentitySession { iss:string; aud:string; sub:string; sid:string; iat:number; exp:number; roleBindings:IdentityRoleBinding[] }
export function findOrCreateExternalIdentity(input:{issuer:string;subject:string;email?:string|null;emailVerified?:boolean;displayName?:string|null},filename?:string):{userId:string;created:boolean};
export function createIdentitySession(userId:string,options?:{filename?:string;ttlSeconds?:number}):{token:string;expiresAt:string;sessionId:string};
export function resolveIdentitySession(token:string,options?:{filename?:string;now?:number}):IdentitySession|null;
export function revokeIdentitySession(token:string,options?:{filename?:string}):boolean;
export function revokeAllIdentitySessions(userId:string,options?:{filename?:string}):number;
export function assignIdentityRole(input:{actorSession:IdentitySession;userId:string;role:"customer"|"manager"|"admin";scopeId?:string|null},options?:{filename?:string}):{id:string;reused:boolean};
export function revokeIdentityRole(input:{actorSession:IdentitySession;userId:string;role:"customer"|"manager"|"admin";scopeId?:string|null},options?:{filename?:string}):boolean;
export function suspendIdentityUser(userId:string,actorSession:IdentitySession,options?:{filename?:string}):boolean;

export function createLoginTransaction(input:{state:string;nonce:string;codeVerifier:string;redirectTo?:string},options?:{filename?:string}):{id:string;expiresAt:string};
export function consumeLoginTransaction(state:string,options?:{filename?:string;now?:number}):{nonce:string;codeVerifier:string;redirectTo:string}|null;
