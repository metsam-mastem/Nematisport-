export interface IdentityRoleBinding { role: "customer" | "manager" | "admin"; scopeId: string | null }
export interface IdentitySession { iss:string; aud:string; sub:string; sid:string; iat:number; exp:number; roleBindings:IdentityRoleBinding[]; permissionGrants?:Array<{permissionKey:string;scopeId:string|null}> }
export function findOrCreateExternalIdentity(input:{issuer:string;subject:string;email?:string|null;emailVerified?:boolean;displayName?:string|null},filename?:string):{userId:string;created:boolean};
export function createIdentitySession(userId:string,options?:{filename?:string;ttlSeconds?:number}):{token:string;expiresAt:string;sessionId:string};
export function resolveIdentitySession(token:string,options?:{filename?:string;now?:number}):IdentitySession|null;
export function revokeIdentitySession(token:string,options?:{filename?:string}):boolean;
export function revokeAllIdentitySessions(userId:string,options?:{filename?:string;actorId?:string}):number;
export function assignIdentityRole(input:{actorSession:IdentitySession;userId:string;role:"customer"|"manager"|"admin";scopeId?:string|null},options?:{filename?:string}):{id:string;reused:boolean};
export function revokeIdentityRole(input:{actorSession:IdentitySession;userId:string;role:"customer"|"manager"|"admin";scopeId?:string|null},options?:{filename?:string}):boolean;
export function suspendIdentityUser(userId:string,actorSession:IdentitySession,options?:{filename?:string}):boolean;
export function createLoginTransaction(input:{state:string;nonce:string;codeVerifier:string;redirectTo?:string},options?:{filename?:string}):{id:string;expiresAt:string};
export function consumeLoginTransaction(state:string,options?:{filename?:string;now?:number}):{nonce:string;codeVerifier:string;redirectTo:string}|null;

export function bootstrapFirstAdmin(input:{issuer:string;subject:string;confirmation:string},options?:{filename?:string}):{userId:string;roleBindingId:string};
export function listIdentityUsers(options?:{filename?:string;limit?:number;offset?:number;query?:string}):Array<{id:string;status:string;email:string|null;emailVerified:boolean;displayName:string|null;createdAt:string;updatedAt:string;roleBindings:IdentityRoleBinding[];customRoleBindings?:Array<{id:string;roleId:string;key:string;name:string;scopeId:string|null}>}>;
export function listIdentityAuditEvents(options?:{filename?:string;limit?:number;offset?:number}):Array<{id:string;eventType:string;entityType:string;entityId:string;payload:Record<string,unknown>;createdAt:string}>;
