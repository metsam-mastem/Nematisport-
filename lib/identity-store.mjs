import { createHash, randomBytes, randomUUID } from "node:crypto";
import { openLocalDatabase } from "./local-db.mjs";
import { authorizeAccess } from "./identity-access.mjs";
import { readCustomRoleGrants } from "./custom-role-store.mjs";
const MAX_SESSION_SECONDS=7*24*60*60, ROLES=new Set(["customer","manager","admin"]);
function dbFor(filename){const db=openLocalDatabase(filename);db.exec(`
CREATE TABLE IF NOT EXISTS identity_users(id TEXT PRIMARY KEY,status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended','disabled')),email TEXT,email_verified INTEGER NOT NULL DEFAULT 0 CHECK(email_verified IN (0,1)),display_name TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS identity_external_accounts(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES identity_users(id) ON DELETE RESTRICT,issuer TEXT NOT NULL,provider_subject TEXT NOT NULL,email TEXT,email_verified INTEGER NOT NULL DEFAULT 0 CHECK(email_verified IN (0,1)),created_at TEXT NOT NULL,last_login_at TEXT NOT NULL,UNIQUE(issuer,provider_subject));
CREATE INDEX IF NOT EXISTS identity_external_user_idx ON identity_external_accounts(user_id);
CREATE TABLE IF NOT EXISTS identity_role_bindings(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES identity_users(id) ON DELETE RESTRICT,role TEXT NOT NULL CHECK(role IN ('customer','manager','admin')),scope_id TEXT,granted_by TEXT NOT NULL,granted_at TEXT NOT NULL,revoked_at TEXT);
CREATE INDEX IF NOT EXISTS identity_roles_user_idx ON identity_role_bindings(user_id,revoked_at);
CREATE TABLE IF NOT EXISTS identity_sessions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES identity_users(id) ON DELETE RESTRICT,token_hash TEXT NOT NULL UNIQUE,created_at TEXT NOT NULL,expires_at TEXT NOT NULL,last_seen_at TEXT NOT NULL,revoked_at TEXT);
CREATE INDEX IF NOT EXISTS identity_sessions_user_idx ON identity_sessions(user_id,revoked_at);
CREATE TABLE IF NOT EXISTS identity_login_transactions(id TEXT PRIMARY KEY,state_hash TEXT NOT NULL UNIQUE,nonce TEXT NOT NULL,code_verifier TEXT NOT NULL,redirect_to TEXT NOT NULL,created_at TEXT NOT NULL,expires_at TEXT NOT NULL,consumed_at TEXT);
CREATE INDEX IF NOT EXISTS identity_login_expiry_idx ON identity_login_transactions(expires_at,consumed_at);
`);return db;}
function audit(db,actorId,eventType,entityType,entityId,details={}){db.prepare("INSERT INTO audit_events(id,event_type,entity_type,entity_id,payload_json,created_at) VALUES(?,?,?,?,?,?)").run(randomUUID(),eventType,entityType,entityId,JSON.stringify({actor_id:actorId,...details}),new Date().toISOString());}
function validateRoleBinding(role,scopeId){if(!ROLES.has(role))throw new Error("invalid_role");if(role==="customer"&&scopeId!==null)throw new Error("invalid_role_scope");if(role==="manager"&&(typeof scopeId!=="string"||!scopeId.trim()||scopeId.length>120))throw new Error("invalid_role_scope");if(role==="admin"&&scopeId!==null)throw new Error("invalid_role_scope");}
function readBindings(db,userId){return db.prepare("SELECT role,scope_id AS scopeId FROM identity_role_bindings WHERE user_id=? AND revoked_at IS NULL ORDER BY granted_at").all(userId);}
function requireActorSession(candidate,permission,options={},dbOverride){
 if(!candidate||typeof candidate.sub!=="string"||typeof candidate.sid!=="string")throw new Error("forbidden");
 const db=dbOverride??dbFor(options.filename);
 const row=db.prepare("SELECT s.id AS sid,s.user_id AS sub,s.created_at AS createdAt,s.expires_at AS expiresAt,u.status FROM identity_sessions s JOIN identity_users u ON u.id=s.user_id WHERE s.id=? AND s.user_id=? AND s.revoked_at IS NULL").get(candidate.sid,candidate.sub);
 const expiresAt=Date.parse(row?.expiresAt??"");
 if(!row||row.status!=="active"||!Number.isFinite(expiresAt)||expiresAt<=(options.now??Date.now()))throw new Error("forbidden");
 const session=Object.freeze({iss:"nematisport-identity",aud:"nematisport-web",sub:row.sub,sid:row.sid,iat:Math.floor(Date.parse(row.createdAt)/1000),exp:Math.floor(Date.parse(row.expiresAt)/1000),roleBindings:readBindings(db,row.sub),permissionGrants:readCustomRoleGrants(db,row.sub)});
 if(!session.roleBindings.length||!authorizeAccess(session,permission))throw new Error("forbidden");
 return session;
}
/** Call only after OIDC issuer, audience, signature, nonce, state and PKCE have been validated. Never links accounts by email. */
export function findOrCreateExternalIdentity(input,filename){
 if(!input||typeof input.issuer!=="string"||!input.issuer||input.issuer.length>500||typeof input.subject!=="string"||!input.subject||input.subject.length>255)throw new Error("invalid_external_identity");
 const email=typeof input.email==="string"&&input.email.length<=254?input.email:null,emailVerified=input.emailVerified===true&&Boolean(email),displayName=typeof input.displayName==="string"?input.displayName.slice(0,120):null;
 const db=dbFor(filename),now=new Date().toISOString();db.exec("BEGIN IMMEDIATE");
 try{
  const existing=db.prepare("SELECT id,user_id FROM identity_external_accounts WHERE issuer=? AND provider_subject=?").get(input.issuer,input.subject);
  if(existing){
   db.prepare("UPDATE identity_external_accounts SET email=?,email_verified=?,last_login_at=? WHERE id=?").run(email,emailVerified?1:0,now,existing.id);
   if(emailVerified)db.prepare("UPDATE identity_users SET email=?,email_verified=1,display_name=COALESCE(?,display_name),updated_at=? WHERE id=?").run(email,displayName,now,existing.user_id);
   else db.prepare("UPDATE identity_users SET display_name=COALESCE(?,display_name),updated_at=? WHERE id=?").run(displayName,now,existing.user_id);
   db.exec("COMMIT");return{userId:existing.user_id,created:false};
  }
  const userId=randomUUID(),externalId=randomUUID();
  db.prepare("INSERT INTO identity_users(id,status,email,email_verified,display_name,created_at,updated_at) VALUES(?,'active',?,?,?,?,?)").run(userId,emailVerified?email:null,emailVerified?1:0,displayName,now,now);
  db.prepare("INSERT INTO identity_external_accounts(id,user_id,issuer,provider_subject,email,email_verified,created_at,last_login_at) VALUES(?,?,?,?,?,?,?,?)").run(externalId,userId,input.issuer,input.subject,email,emailVerified?1:0,now,now);
  db.prepare("INSERT INTO identity_role_bindings(id,user_id,role,scope_id,granted_by,granted_at) VALUES(?,?,'customer',NULL,'system:self-registration',?)").run(randomUUID(),userId,now);
  audit(db,userId,"identity.user.created","identity_user",userId,{source:"external_identity"});db.exec("COMMIT");return{userId,created:true};
 }catch(error){db.exec("ROLLBACK");throw error;}
}
/** Returns the raw opaque token once. Only its SHA-256 digest is persisted. */
export function createIdentitySession(userId,options={}){
 const db=dbFor(options.filename),now=Date.now(),ttl=Math.max(60,Math.min(Number.isInteger(options.ttlSeconds)?options.ttlSeconds:3600,MAX_SESSION_SECONDS));
 const user=db.prepare("SELECT id,status FROM identity_users WHERE id=?").get(userId);if(!user||user.status!=="active")throw new Error("identity_not_active");
 if(!readBindings(db,userId).length)throw new Error("identity_has_no_roles");
 const token=randomBytes(32).toString("base64url"),tokenHash=createHash("sha256").update(token).digest("hex"),id=randomUUID(),createdAt=new Date(now).toISOString(),expiresAt=new Date(now+ttl*1000).toISOString();
 db.prepare("INSERT INTO identity_sessions(id,user_id,token_hash,created_at,expires_at,last_seen_at) VALUES(?,?,?,?,?,?)").run(id,userId,tokenHash,createdAt,expiresAt,createdAt);
 audit(db,userId,"identity.session.created","identity_session",id,{expires_at:expiresAt});return{token,expiresAt,sessionId:id};
}
export function resolveIdentitySession(token,options={}){
 if(typeof token!=="string"||token.length<32||token.length>256)return null;
 const db=dbFor(options.filename),tokenHash=createHash("sha256").update(token).digest("hex");
 const row=db.prepare("SELECT s.id AS sid,s.user_id AS userId,s.created_at AS createdAt,s.expires_at AS expiresAt,u.status FROM identity_sessions s JOIN identity_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.revoked_at IS NULL").get(tokenHash);
 if(!row||row.status!=="active"||Date.parse(row.expiresAt)<=(options.now??Date.now()))return null;
 const roleBindings=readBindings(db,row.userId);if(!roleBindings.length)return null;
 return Object.freeze({iss:"nematisport-identity",aud:"nematisport-web",sub:row.userId,sid:row.sid,iat:Math.floor(Date.parse(row.createdAt)/1000),exp:Math.floor(Date.parse(row.expiresAt)/1000),roleBindings,permissionGrants:readCustomRoleGrants(db,row.userId)});
}
export function revokeIdentitySession(token,options={}){
 if(typeof token!=="string"||token.length<32||token.length>256)return false;
 const db=dbFor(options.filename),hash=createHash("sha256").update(token).digest("hex"),row=db.prepare("SELECT id,user_id FROM identity_sessions WHERE token_hash=? AND revoked_at IS NULL").get(hash);if(!row)return false;
 const now=new Date().toISOString();db.prepare("UPDATE identity_sessions SET revoked_at=? WHERE id=? AND revoked_at IS NULL").run(now,row.id);audit(db,row.user_id,"identity.session.revoked","identity_session",row.id);return true;
}
export function revokeAllIdentitySessions(userId,options={}){
 const db=dbFor(options.filename),now=new Date().toISOString(),result=db.prepare("UPDATE identity_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").run(now,userId);
 audit(db,options.actorId??userId,"identity.sessions.revoked_all","identity_user",userId,{count:Number(result.changes)});return Number(result.changes);
}
export function assignIdentityRole(input,options={}){
 const{actorSession:actorCandidate,userId,role,scopeId=null}=input??{};
 validateRoleBinding(role,scopeId);
 // Admin elevation is deliberately reserved for the separately audited offline bootstrap.
 const db=dbFor(options.filename),now=new Date().toISOString();db.exec("BEGIN IMMEDIATE");
 try{
  const actorSession=requireActorSession(actorCandidate,"roles:assign",options,db);
  if(role==="admin")throw new Error("admin_bootstrap_required");
  if(actorSession.sub===userId)throw new Error("self_role_assignment_forbidden");
  const target=db.prepare("SELECT id,status FROM identity_users WHERE id=?").get(userId);if(!target||target.status!=="active")throw new Error("identity_not_active");
  const existing=db.prepare("SELECT id FROM identity_role_bindings WHERE user_id=? AND role=? AND scope_id IS ? AND revoked_at IS NULL").get(userId,role,scopeId);
  if(existing){db.exec("COMMIT");return{id:existing.id,reused:true};}
  const id=randomUUID();db.prepare("INSERT INTO identity_role_bindings(id,user_id,role,scope_id,granted_by,granted_at) VALUES(?,?,?,?,?,?)").run(id,userId,role,scopeId,actorSession.sub,now);
  revokeAllIdentitySessions(userId,{...options,actorId:actorSession.sub});audit(db,actorSession.sub,"identity.role.assigned","identity_user",userId,{role,scope_id:scopeId});db.exec("COMMIT");return{id,reused:false};
 }catch(error){db.exec("ROLLBACK");throw error;}
}
export function revokeIdentityRole(input,options={}){
 const{actorSession:actorCandidate,userId,role,scopeId=null}=input??{};
 const db=dbFor(options.filename),now=new Date().toISOString();db.exec("BEGIN IMMEDIATE");
 try{
  const actorSession=requireActorSession(actorCandidate,"roles:revoke",options,db);
  if(actorSession.sub===userId)throw new Error("self_role_revocation_forbidden");
  const binding=db.prepare("SELECT id FROM identity_role_bindings WHERE user_id=? AND role=? AND scope_id IS ? AND revoked_at IS NULL").get(userId,role,scopeId);
  if(!binding){db.exec("COMMIT");return false;}
  if(role==="admin"){const count=db.prepare("SELECT COUNT(*) AS count FROM identity_role_bindings b JOIN identity_users u ON u.id=b.user_id WHERE b.role='admin' AND b.revoked_at IS NULL AND u.status='active'").get().count;if(count<=1)throw new Error("last_admin_cannot_be_revoked");}
  db.prepare("UPDATE identity_role_bindings SET revoked_at=? WHERE id=?").run(now,binding.id);
  revokeAllIdentitySessions(userId,{...options,actorId:actorSession.sub});
  audit(db,actorSession.sub,"identity.role.revoked","identity_user",userId,{role,scope_id:scopeId});db.exec("COMMIT");return true;
 }catch(error){db.exec("ROLLBACK");throw error;}
}
export function suspendIdentityUser(userId,actorCandidate,options={}){
 const db=dbFor(options.filename),now=new Date().toISOString();db.exec("BEGIN IMMEDIATE");
 try{
  const actorSession=requireActorSession(actorCandidate,"account:suspend",options,db);
  if(actorSession.sub===userId)throw new Error("self_suspension_forbidden");
  const target=db.prepare("SELECT id,status FROM identity_users WHERE id=?").get(userId);if(!target)throw new Error("identity_not_found");
  if(target.status!=="suspended"){
   db.prepare("UPDATE identity_users SET status='suspended',updated_at=? WHERE id=?").run(now,userId);
   revokeAllIdentitySessions(userId,{...options,actorId:actorSession.sub});
   audit(db,actorSession.sub,"identity.user.suspended","identity_user",userId);
  }
  db.exec("COMMIT");return true;
 }catch(error){db.exec("ROLLBACK");throw error;}
}
/** Stores one-time OIDC state/nonce/PKCE material for at most ten minutes. */
export function createLoginTransaction(input,options={}){
 const {state,nonce,codeVerifier,redirectTo="/account"}=input??{};
 const validOpaque=(value,min,max)=>typeof value==="string"&&value.length>=min&&value.length<=max&&/^[A-Za-z0-9_-]+$/.test(value);
 if(!validOpaque(state,32,256)||!validOpaque(nonce,32,256)||
    typeof codeVerifier!=="string"||!/^[A-Za-z0-9._~-]{43,128}$/.test(codeVerifier)||
    typeof redirectTo!=="string"||!redirectTo.startsWith("/")||redirectTo.startsWith("//")||
    redirectTo.includes("\\")||/[\u0000-\u001f\u007f]/.test(redirectTo)||/%(?:5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(redirectTo)||redirectTo.length>500){
  throw new Error("invalid_login_transaction");
 }
 let parsed;
 try{parsed=new URL(redirectTo,"https://nemati.invalid");}catch{throw new Error("invalid_login_transaction");}
 if(parsed.origin!=="https://nemati.invalid"||!parsed.pathname.startsWith("/")||parsed.pathname.startsWith("//"))throw new Error("invalid_login_transaction");
 const safeRedirect=parsed.pathname+parsed.search+parsed.hash;
 const db=dbFor(options.filename),now=options.now??Date.now(),id=randomUUID(),createdAt=new Date(now).toISOString(),expiresAt=new Date(now+10*60*1000).toISOString();
 const stateHash=createHash("sha256").update(state).digest("hex");
 db.exec("BEGIN IMMEDIATE");
 try{
  const consumedBefore=new Date(now-60*60*1000).toISOString();
  db.prepare("DELETE FROM identity_login_transactions WHERE expires_at<=? OR (consumed_at IS NOT NULL AND consumed_at<=?)").run(createdAt,consumedBefore);
  db.prepare("INSERT INTO identity_login_transactions(id,state_hash,nonce,code_verifier,redirect_to,created_at,expires_at) VALUES(?,?,?,?,?,?,?)")
   .run(id,stateHash,nonce,codeVerifier,safeRedirect,createdAt,expiresAt);
  db.exec("COMMIT");
  return {id,expiresAt};
 }catch(error){db.exec("ROLLBACK");throw error;}
}
/** Atomically consumes an OIDC transaction; state can never be replayed. */
export function consumeLoginTransaction(state,options={}){
 if(typeof state!=="string"||state.length<32||state.length>256||!/^[A-Za-z0-9_-]+$/.test(state))return null;
 const db=dbFor(options.filename),stateHash=createHash("sha256").update(state).digest("hex"),now=new Date(options.now??Date.now()).toISOString();
 db.exec("BEGIN IMMEDIATE");
 try{
  const row=db.prepare("SELECT id,nonce,code_verifier AS codeVerifier,redirect_to AS redirectTo,expires_at AS expiresAt FROM identity_login_transactions WHERE state_hash=? AND consumed_at IS NULL AND expires_at>?").get(stateHash,now);
  if(!row){db.exec("COMMIT");return null;}
  const result=db.prepare("UPDATE identity_login_transactions SET consumed_at=? WHERE id=? AND consumed_at IS NULL").run(now,row.id);
  if(Number(result.changes)!==1){db.exec("COMMIT");return null;}
  db.exec("COMMIT");return {nonce:row.nonce,codeVerifier:row.codeVerifier,redirectTo:row.redirectTo};
 }catch(error){db.exec("ROLLBACK");throw error;}
}

/** First-admin bootstrap is an operator-only operation and is disabled after the first global admin exists. */
export function bootstrapFirstAdmin(input,options={}){
 const {issuer,subject,confirmation}=input??{};
 if(confirmation!=="NEMATI_BOOTSTRAP_FIRST_ADMIN")throw new Error("bootstrap_confirmation_required");
 if(typeof issuer!=="string"||!issuer||typeof subject!=="string"||!subject)throw new Error("invalid_bootstrap_identity");
 const db=dbFor(options.filename),now=new Date().toISOString();db.exec("BEGIN IMMEDIATE");
 try{
  const admins=db.prepare("SELECT COUNT(*) AS count FROM identity_role_bindings r JOIN identity_users u ON u.id=r.user_id WHERE r.role='admin' AND r.revoked_at IS NULL AND u.status='active'").get().count;
  if(admins>0)throw new Error("admin_already_bootstrapped");
  const account=db.prepare("SELECT u.id,u.status FROM identity_external_accounts e JOIN identity_users u ON u.id=e.user_id WHERE e.issuer=? AND e.provider_subject=?").get(issuer,subject);
  if(!account)throw new Error("external_identity_not_found");
  if(account.status!=="active")throw new Error("identity_not_active");
  // Retire stale admin bindings from suspended/disabled accounts before recovery;
  // otherwise reactivating an old account could silently restore global access.
  const inactiveAdmins=db.prepare("SELECT r.id,r.user_id FROM identity_role_bindings r JOIN identity_users u ON u.id=r.user_id WHERE r.role='admin' AND r.revoked_at IS NULL AND u.status<>'active'").all();
  for(const stale of inactiveAdmins){
   db.prepare("UPDATE identity_role_bindings SET revoked_at=? WHERE id=? AND revoked_at IS NULL").run(now,stale.id);
   audit(db,"system:first-admin-bootstrap","identity.admin.inactive_binding_revoked","identity_user",stale.user_id);
  }
  const id=randomUUID();
  db.prepare("INSERT INTO identity_role_bindings(id,user_id,role,scope_id,granted_by,granted_at) VALUES(?,?,'admin',NULL,'system:first-admin-bootstrap',?)").run(id,account.id,now);
  revokeAllIdentitySessions(account.id,{...options,actorId:"system:first-admin-bootstrap"});
  audit(db,"system:first-admin-bootstrap","identity.admin.bootstrapped","identity_user",account.id,{issuer});
  db.exec("COMMIT");return {userId:account.id,roleBindingId:id};
 }catch(error){db.exec("ROLLBACK");throw error;}
}

export function listIdentityUsers(options={}){
 const db=dbFor(options.filename),limit=Math.max(1,Math.min(Number.isInteger(options.limit)?options.limit:50,100)),offset=Math.max(0,Number.isInteger(options.offset)?options.offset:0);
 const query=typeof options.query==="string"?options.query.trim().slice(0,100):"";
 const rows=query
  ? db.prepare("SELECT id,status,email,email_verified AS emailVerified,display_name AS displayName,created_at AS createdAt,updated_at AS updatedAt FROM identity_users WHERE id LIKE ? OR email LIKE ? OR display_name LIKE ? ORDER BY created_at DESC LIMIT ? OFFSET ?").all("%"+query+"%","%"+query+"%","%"+query+"%",limit,offset)
  : db.prepare("SELECT id,status,email,email_verified AS emailVerified,display_name AS displayName,created_at AS createdAt,updated_at AS updatedAt FROM identity_users ORDER BY created_at DESC LIMIT ? OFFSET ?").all(limit,offset);
 return rows.map(row=>{
  readCustomRoleGrants(db,row.id);
  const customRoleBindings=db.prepare(`SELECT a.id,r.id AS roleId,r.role_key AS key,r.name,a.scope_id AS scopeId
   FROM identity_custom_role_assignments a JOIN custom_roles r ON r.id=a.role_id
   WHERE a.user_id=? AND a.revoked_at IS NULL AND r.status='active' ORDER BY r.name`).all(row.id);
  return {...row,emailVerified:Boolean(row.emailVerified),roleBindings:readBindings(db,row.id).map(binding=>({role:binding.role,scopeId:binding.scopeId})),customRoleBindings};
 });
}

export function listIdentityAuditEvents(options={}){
 const db=dbFor(options.filename),limit=Math.max(1,Math.min(Number.isInteger(options.limit)?options.limit:50,100)),offset=Math.max(0,Number.isInteger(options.offset)?options.offset:0);
 return db.prepare("SELECT id,event_type AS eventType,entity_type AS entityType,entity_id AS entityId,payload_json AS payloadJson,created_at AS createdAt FROM audit_events ORDER BY created_at DESC LIMIT ? OFFSET ?")
  .all(limit,offset).map(row=>{let payload={};try{payload=JSON.parse(row.payloadJson);}catch{}return{id:row.id,eventType:row.eventType,entityType:row.entityType,entityId:row.entityId,payload,createdAt:row.createdAt};});
}
