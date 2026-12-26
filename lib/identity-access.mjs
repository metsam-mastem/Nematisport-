import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
export const SESSION_COOKIE = "nemati_session";
export const SESSION_AUDIENCE = "nematisport-web";
export const SESSION_ISSUER = "nematisport-identity";
export const ROLE_PERMISSIONS = Object.freeze({
 customer: Object.freeze(["account:read:self","account:update:self","orders:create","orders:read:self","inquiries:create:self"]),
 manager: Object.freeze(["portal:manager:view","orders:read:scope","orders:update:scope","inquiries:read:scope","inquiries:update:scope","catalog:read:scope","catalog:update:scope","production:read:scope","production:update:scope","reports:read:scope","staff:read:scope"]),
 admin: Object.freeze(["portal:admin:view","portal:manager:view","portal:customer-support:view","account:read:any","account:update:any","account:suspend","roles:read","roles:assign","roles:revoke","orders:read:any","orders:update:any","orders:refund:request","inquiries:read:any","inquiries:update:any","catalog:read:any","catalog:create","catalog:update:any","catalog:publish","production:read:any","production:update:any","staff:read:any","staff:manage","reports:read:any","settings:read","settings:update","audit:read"])
});
const KNOWN_ROLES = new Set(Object.keys(ROLE_PERMISSIONS));
const MAX_SESSION_SECONDS = 604800;
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const signature = (value, secret) => createHmac("sha256", secret).update(value).digest("base64url");
function safeEqual(a,b) { const x=Buffer.from(a), y=Buffer.from(b); return x.length===y.length && timingSafeEqual(x,y); }
function validBindings(bindings) {
 return Array.isArray(bindings) && bindings.length>0 && bindings.length<=20 && bindings.every(b =>
  b && KNOWN_ROLES.has(b.role) &&
  (b.role==="customer" ? b.scopeId===null :
   b.role==="manager" ? typeof b.scopeId==="string" && b.scopeId.trim().length>0 :
   b.role==="admin" && b.scopeId===null));
}
/** Server-only: call only after a trusted OIDC callback validates issuer, audience, signature, nonce, state and PKCE. */
export function issueSessionToken(identity,secret,options={}) {
 if(typeof secret!=="string" || secret.length<32) throw new Error("session_secret_not_configured");
 if(!identity || typeof identity.subject!=="string" || !identity.subject || !validBindings(identity.roleBindings)) throw new Error("invalid_verified_identity");
 const now=Math.floor((options.now ?? Date.now())/1000), requested=Number.isInteger(options.ttlSeconds)?options.ttlSeconds:3600;
 const ttl=Math.max(60,Math.min(requested,MAX_SESSION_SECONDS));
 const payload={iss:SESSION_ISSUER,aud:SESSION_AUDIENCE,sub:identity.subject,sid:randomUUID(),iat:now,exp:now+ttl,roleBindings:identity.roleBindings};
 const encoded=encode(payload); return encoded+"."+signature(encoded,secret);
}
export function verifySessionToken(token,secret,options={}) {
 if(typeof token!=="string" || token.length>8192 || typeof secret!=="string" || secret.length<32) return null;
 const parts=token.split("."); if(parts.length!==2 || !parts[0] || !parts[1] || !safeEqual(signature(parts[0],secret),parts[1])) return null;
 try {
  const p=JSON.parse(Buffer.from(parts[0],"base64url").toString("utf8")), now=Math.floor((options.now ?? Date.now())/1000);
  if(p.iss!==SESSION_ISSUER || p.aud!==SESSION_AUDIENCE || typeof p.sub!=="string" || !p.sub || typeof p.sid!=="string" ||
   !Number.isInteger(p.iat) || !Number.isInteger(p.exp) || p.exp<=now || p.iat>now+60 || p.exp-p.iat>MAX_SESSION_SECONDS || !validBindings(p.roleBindings)) return null;
  return Object.freeze(p);
 } catch { return null; }
}
export function parseCookie(header,name=SESSION_COOKIE) {
 if(typeof header!=="string") return null;
 for(const part of header.split(";")) { const i=part.indexOf("="); if(i<0 || part.slice(0,i).trim()!==name) continue; try{return decodeURIComponent(part.slice(i+1).trim());}catch{return null;} }
 return null;
}
export function authorizeAccess(session,permission,context={}) {
 if(!session || typeof permission!=="string") return false;
 for(const b of session.roleBindings ?? []) {
  if(!(ROLE_PERMISSIONS[b.role] ?? []).includes(permission)) continue;
  if(b.role==="admin" && b.scopeId===null) return true;
  if(b.role==="customer" && permission.endsWith(":self") && typeof context.ownerId==="string" && context.ownerId===session.sub) return true;
  if(b.role==="manager" && b.scopeId && permission==="portal:manager:view") return true;
  if(b.role==="manager" && b.scopeId && typeof context.scopeId==="string" && b.scopeId===context.scopeId) return true;
 }
 return false;
}
export function getRoleNames(session) { return [...new Set((session?.roleBindings ?? []).map(b=>b.role))]; }
export function canEnterPortal(session,portal) {
 if(portal==="account") return Boolean(session);
 if(portal==="manager") return authorizeAccess(session,"portal:manager:view");
 if(portal==="admin") return authorizeAccess(session,"portal:admin:view");
 return false;
}
