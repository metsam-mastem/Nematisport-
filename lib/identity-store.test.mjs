import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {openLocalDatabase,closeLocalDatabase} from "./local-db.mjs";
import {findOrCreateExternalIdentity,createIdentitySession,resolveIdentitySession,revokeIdentitySession,assignIdentityRole,revokeIdentityRole,suspendIdentityUser,createLoginTransaction,consumeLoginTransaction,bootstrapFirstAdmin,listIdentityUsers,listIdentityAuditEvents} from "./identity-store.mjs";
function withDb(run){const dir=mkdtempSync(join(tmpdir(),"nemati-identity-")),filename=join(dir,"identity.sqlite");try{return run(filename);}finally{closeLocalDatabase(filename);rmSync(dir,{recursive:true,force:true});}}
function createUser(filename,subject){return findOrCreateExternalIdentity({issuer:"https://id.example.test",subject,email:subject+"@example.test",emailVerified:true},filename).userId;}
function adminSession(filename,id){const userId=findOrCreateExternalIdentity({issuer:"https://id.example.test",subject:"bootstrap-"+id},filename).userId;const db=openLocalDatabase(filename),now=new Date().toISOString();db.prepare("UPDATE identity_role_bindings SET revoked_at=? WHERE user_id=? AND role='customer' AND revoked_at IS NULL").run(now,userId);db.prepare("INSERT INTO identity_role_bindings(id,user_id,role,scope_id,granted_by,granted_at) VALUES(?,?,'admin',NULL,'test',?)").run("admin-role-"+id,userId,now);const issued=createIdentitySession(userId,{filename}),session=resolveIdentitySession(issued.token,{filename});return{...session,token:issued.token,userId};}
test("does not link accounts by matching email",()=>withDb(filename=>{const a=findOrCreateExternalIdentity({issuer:"https://id.example.test",subject:"a",email:"same@example.test",emailVerified:true},filename),b=findOrCreateExternalIdentity({issuer:"https://other.example.test",subject:"b",email:"same@example.test",emailVerified:true},filename);assert.notEqual(a.userId,b.userId);assert.equal(openLocalDatabase(filename).prepare("SELECT COUNT(*) AS n FROM identity_users").get().n,2);}));
test("new external identities receive customer-only access and reuse provider subject",()=>withDb(filename=>{const a=findOrCreateExternalIdentity({issuer:"https://id.example.test",subject:"a"},filename),b=findOrCreateExternalIdentity({issuer:"https://id.example.test",subject:"a"},filename);assert.equal(a.userId,b.userId);assert.equal(b.created,false);const token=createIdentitySession(a.userId,{filename}),s=resolveIdentitySession(token.token,{filename});assert.equal(s.sub,a.userId);assert.equal(s.roleBindings.length,1);assert.equal(s.roleBindings[0].role,"customer");assert.equal(s.roleBindings[0].scopeId,null);}));
test("stores only token digest and supports immediate revocation",()=>withDb(filename=>{const id=createUser(filename,"one"),issued=createIdentitySession(id,{filename}),row=openLocalDatabase(filename).prepare("SELECT token_hash FROM identity_sessions WHERE id=?").get(issued.sessionId);assert.notEqual(row.token_hash,issued.token);assert.equal(resolveIdentitySession(issued.token,{filename})?.sub,id);assert.equal(revokeIdentitySession(issued.token,{filename}),true);assert.equal(resolveIdentitySession(issued.token,{filename}),null);}));
test("enforces role scope invariants and blocks admin grants without bootstrap",()=>withDb(filename=>{const admin=adminSession(filename,"admin-1"),target=createUser(filename,"target");assert.throws(()=>assignIdentityRole({actorSession:admin,userId:target,role:"manager",scopeId:null},{filename}),/invalid_role_scope/);assert.throws(()=>assignIdentityRole({actorSession:admin,userId:target,role:"admin",scopeId:null},{filename}),/admin_bootstrap_required/);const grant=assignIdentityRole({actorSession:admin,userId:target,role:"manager",scopeId:"sportswear"},{filename});assert.equal(grant.reused,false);assert.equal(resolveIdentitySession(createIdentitySession(target,{filename}).token,{filename}).roleBindings.some(x=>x.role==="manager"),true);}));
test("role changes revoke sessions and self-role changes are denied",()=>withDb(filename=>{const admin=adminSession(filename,"admin-1"),target=createUser(filename,"target"),issued=createIdentitySession(target,{filename});assignIdentityRole({actorSession:admin,userId:target,role:"manager",scopeId:"print"},{filename});assert.equal(resolveIdentitySession(issued.token,{filename}),null);assert.throws(()=>revokeIdentityRole({actorSession:admin,userId:admin.userId,role:"admin",scopeId:null},{filename}),/self_role_revocation_forbidden/);const admin2=adminSession(filename,"admin-2");assert.equal(revokeIdentityRole({actorSession:admin2,userId:admin.userId,role:"admin",scopeId:null},{filename}),true);assert.throws(()=>revokeIdentityRole({actorSession:admin2,userId:admin2.userId,role:"admin",scopeId:null},{filename}),/self_role_revocation_forbidden/);}));
test("rejects forged actor session identifiers",()=>withDb(filename=>{const admin=adminSession(filename,"forged-admin"),target=createUser(filename,"forged-target");const forged={...admin,sid:"00000000-0000-4000-8000-000000000000"};assert.throws(()=>assignIdentityRole({actorSession:forged,userId:target,role:"manager",scopeId:"sales"},{filename}),/forbidden/);}));
test("privileged identity operations revalidate the persisted actor session",()=>withDb(filename=>{const admin=adminSession(filename,"session-admin"),target=createUser(filename,"session-target");assert.equal(revokeIdentitySession(admin.token,{filename}),true);assert.throws(()=>assignIdentityRole({actorSession:admin,userId:target,role:"manager",scopeId:"sales"},{filename}),/forbidden/);}));
test("suspension revokes every active session",()=>withDb(filename=>{const admin=adminSession(filename,"admin-1"),target=createUser(filename,"target"),issued=createIdentitySession(target,{filename});assert.equal(suspendIdentityUser(target,admin,{filename}),true);assert.equal(resolveIdentitySession(issued.token,{filename}),null);}));
test("OIDC login transaction is single-use and retains PKCE material only server-side",()=>withDb(filename=>{
 const state="s".repeat(48),nonce="n".repeat(48),codeVerifier="v".repeat(64);
 createLoginTransaction({state,nonce,codeVerifier,redirectTo:"/manager?tab=orders"},{filename});
 const tx=consumeLoginTransaction(state,{filename});
 assert.equal(tx.nonce,nonce);assert.equal(tx.codeVerifier,codeVerifier);assert.equal(tx.redirectTo,"/manager?tab=orders");
 assert.equal(consumeLoginTransaction(state,{filename}),null);
}));
test("OIDC login transaction rejects unsafe redirects and expired state",()=>withDb(filename=>{
 assert.throws(()=>createLoginTransaction({state:"s".repeat(48),nonce:"n".repeat(48),codeVerifier:"v".repeat(64),redirectTo:"//evil.example"},{filename}),/invalid_login_transaction/);
  assert.throws(()=>createLoginTransaction({state:"s".repeat(48),nonce:"n".repeat(48),codeVerifier:"v".repeat(64),redirectTo:"/\\evil.example"},{filename}),/invalid_login_transaction/);
 assert.throws(()=>createLoginTransaction({state:"s".repeat(48),nonce:"n".repeat(48),codeVerifier:"!"},{filename}),/invalid_login_transaction/);
 const state="x".repeat(48);createLoginTransaction({state,nonce:"n".repeat(48),codeVerifier:"v".repeat(64)},{filename});
 assert.equal(consumeLoginTransaction(state,{filename,now:Date.now()+11*60*1000}),null);
}));

test("first-admin bootstrap requires operator confirmation and exact provider identity",()=>withDb(filename=>{
 const userId=createUser(filename,"first-admin");
 assert.throws(()=>bootstrapFirstAdmin({issuer:"https://id.example.test",subject:"first-admin"},{filename}),/bootstrap_confirmation_required/);
 const result=bootstrapFirstAdmin({issuer:"https://id.example.test",subject:"first-admin",confirmation:"NEMATI_BOOTSTRAP_FIRST_ADMIN"},{filename});
 assert.equal(result.userId,userId);
 const session=createIdentitySession(userId,{filename}),resolved=resolveIdentitySession(session.token,{filename});
 assert.equal(resolved.roleBindings.some(x=>x.role==="admin"&&x.scopeId===null),true);
 assert.throws(()=>bootstrapFirstAdmin({issuer:"https://id.example.test",subject:"first-admin",confirmation:"NEMATI_BOOTSTRAP_FIRST_ADMIN"},{filename}),/admin_already_bootstrapped/);
}));
test("first-admin bootstrap never falls back to email matching",()=>withDb(filename=>{
 createUser(filename,"another-subject");
 assert.throws(()=>bootstrapFirstAdmin({issuer:"https://id.example.test",subject:"not-linked",confirmation:"NEMATI_BOOTSTRAP_FIRST_ADMIN"},{filename}),/external_identity_not_found/);
}));
test("admin user and audit queries return scoped role bindings",()=>withDb(filename=>{
 const userId=createUser(filename,"listed-user");
 const admin=adminSession(filename,"query-admin");
 assignIdentityRole({actorSession:admin,userId,role:"manager",scopeId:"sportswear"},{filename});
 const users=listIdentityUsers({filename,query:"listed-user",limit:10});
 assert.equal(users.length,1);assert.equal(users[0].id,userId);assert.equal(users[0].roleBindings.some(x=>x.role==="manager"&&x.scopeId==="sportswear"),true);
 const events=listIdentityAuditEvents({filename,limit:20});
 assert.equal(events.some(x=>x.eventType==="identity.role.assigned"&&x.entityId===userId),true);
 assert.equal(events.some(x=>x.eventType==="identity.sessions.revoked_all"&&x.entityId===userId&&x.payload.actor_id===admin.sub),true);
}));

test("prunes expired and long-consumed OIDC transactions when a new login starts",()=>withDb(filename=>{
 const db=openLocalDatabase(filename),now=Date.now();
 const expired=createLoginTransaction({state:"e".repeat(48),nonce:"E".repeat(48),codeVerifier:"e".repeat(64)},{filename,now:now-11*60*1000});
 const consumed=createLoginTransaction({state:"c".repeat(48),nonce:"C".repeat(48),codeVerifier:"c".repeat(64)},{filename,now});
 db.prepare("UPDATE identity_login_transactions SET consumed_at=? WHERE id=?").run(new Date(now-2*60*60*1000).toISOString(),consumed.id);
 createLoginTransaction({state:"f".repeat(48),nonce:"F".repeat(48),codeVerifier:"f".repeat(64)},{filename,now});
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM identity_login_transactions").get().n,1);
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM identity_login_transactions WHERE id IN (?,?)").get(expired.id,consumed.id).n,0);
}));

test("first-admin bootstrap can recover from a suspended administrator without restoring stale access",()=>withDb(filename=>{
 const firstId=createUser(filename,"first-admin");
 bootstrapFirstAdmin({issuer:"https://id.example.test",subject:"first-admin",confirmation:"NEMATI_BOOTSTRAP_FIRST_ADMIN"},{filename});
 const db=openLocalDatabase(filename);
 db.prepare("UPDATE identity_users SET status='suspended' WHERE id=?").run(firstId);
 const secondId=createUser(filename,"second-admin");
 const result=bootstrapFirstAdmin({issuer:"https://id.example.test",subject:"second-admin",confirmation:"NEMATI_BOOTSTRAP_FIRST_ADMIN"},{filename});
 assert.equal(result.userId,secondId);
 const stale=db.prepare("SELECT revoked_at FROM identity_role_bindings WHERE user_id=? AND role='admin'").get(firstId);
 assert.ok(stale.revoked_at);
 db.prepare("UPDATE identity_users SET status='active' WHERE id=?").run(firstId);
 const session=createIdentitySession(firstId,{filename});
 assert.equal(resolveIdentitySession(session.token,{filename}).roleBindings.some(x=>x.role==="admin"),false);
}));
