import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {openLocalDatabase,closeLocalDatabase} from "./local-db.mjs";
import {findOrCreateExternalIdentity,bootstrapFirstAdmin,createIdentitySession,resolveIdentitySession} from "./identity-store.mjs";
import {authorizeAccess} from "./identity-access.mjs";
import {listIdentityUsers} from "./identity-store.mjs";
import {createCustomRole,listCustomRoles,assignCustomRoleToUser,revokeCustomRoleFromUser,setCustomRolePermissions} from "./custom-role-store.mjs";

function withDb(run){
 const dir=mkdtempSync(join(tmpdir(),"nemati-custom-role-")),filename=join(dir,"identity.sqlite");
 try{return run(filename);}finally{closeLocalDatabase(filename);rmSync(dir,{recursive:true,force:true});}
}
function createUser(filename,subject){
 return findOrCreateExternalIdentity({issuer:"https://id.example.test",subject,email:subject+"@example.test",emailVerified:true},filename).userId;
}
function adminSession(filename){
 const userId=createUser(filename,"custom-role-admin");
 bootstrapFirstAdmin({issuer:"https://id.example.test",subject:"custom-role-admin",confirmation:"NEMATI_BOOTSTRAP_FIRST_ADMIN"},{filename});
 const issued=createIdentitySession(userId,{filename});
 return {...resolveIdentitySession(issued.token,{filename}),token:issued.token};
}

test("creates custom roles from catalog permissions and returns stable role data",()=>withDb(filename=>{
 const admin=adminSession(filename);
 const role=createCustomRole({actorSession:admin,name:"Sales Operator",key:"sales-operator",description:"Sales team scoped access"},{filename});
 assert.equal(role.key,"sales-operator");
 assert.equal(role.status,"active");
 const listed=listCustomRoles({actorSession:admin},{filename});
 assert.equal(listed.length,1);
 assert.equal(listed[0].id,role.id);
}));

test("rejects unknown and critical permissions when configuring custom roles",()=>withDb(filename=>{
 const admin=adminSession(filename);
 const role=createCustomRole({actorSession:admin,name:"Finance Clerk",key:"finance-clerk"},{filename});
 assert.throws(()=>setCustomRolePermissions({actorSession:admin,roleId:role.id,permissions:["unknown:all"]},{filename}),/unknown_permission/);
 assert.throws(()=>setCustomRolePermissions({actorSession:admin,roleId:role.id,permissions:["finance:journal:post"]},{filename}),/critical_permission_requires_approval/);
 assert.throws(()=>setCustomRolePermissions({actorSession:admin,roleId:role.id,permissions:["roles:assign"]},{filename}),/critical_permission_requires_approval/);
}));

test("custom role grants are resolved into live sessions and enforce assigned scope",()=>withDb(filename=>{
 const admin=adminSession(filename),target=createUser(filename,"custom-role-target");
 const role=createCustomRole({actorSession:admin,name:"Sales Operator",key:"sales-operator"},{filename});
 setCustomRolePermissions({actorSession:admin,roleId:role.id,permissions:["orders:read:scope","inquiries:read:scope"]},{filename});
 const assigned=assignCustomRoleToUser({actorSession:admin,userId:target,roleId:role.id,scopeId:"sportswear"},{filename});
 assert.equal(assigned.reused,false);
 const issued=createIdentitySession(target,{filename});
 const session=resolveIdentitySession(issued.token,{filename});
 assert.equal(authorizeAccess(session,"orders:read:scope",{scopeId:"sportswear"}),true);
 assert.equal(authorizeAccess(session,"orders:read:scope",{scopeId:"printing"}),false);
 assert.equal(authorizeAccess(session,"inquiries:read:scope",{scopeId:"sportswear"}),true);
 const listed=listIdentityUsers({filename,query:"custom-role-target",limit:10});
 assert.equal(listed[0].customRoleBindings[0].key,"sales-operator");
 setCustomRolePermissions({actorSession:admin,roleId:role.id,permissions:["orders:read:scope"]},{filename});
 assert.equal(resolveIdentitySession(issued.token,{filename}),null);
}));

test("custom role assignment is idempotent and revocation immediately invalidates sessions",()=>withDb(filename=>{
 const admin=adminSession(filename),target=createUser(filename,"custom-role-target");
 const role=createCustomRole({actorSession:admin,name:"Scoped Viewer",key:"scoped-viewer"},{filename});
 setCustomRolePermissions({actorSession:admin,roleId:role.id,permissions:["orders:read:scope"]},{filename});
 const input={actorSession:admin,userId:target,roleId:role.id,scopeId:"sportswear"};
 assert.equal(assignCustomRoleToUser(input,{filename}).reused,false);
 assert.equal(assignCustomRoleToUser(input,{filename}).reused,true);
 const issued=createIdentitySession(target,{filename});
 assert.ok(resolveIdentitySession(issued.token,{filename}));
 assert.equal(revokeCustomRoleFromUser(input,{filename}),true);
 assert.equal(resolveIdentitySession(issued.token,{filename}),null);
}));

test("prevents self-assignment, forged actors, invalid scopes and role-key collisions",()=>withDb(filename=>{
 const admin=adminSession(filename);
 const role=createCustomRole({actorSession:admin,name:"Scoped Viewer",key:"scoped-viewer"},{filename});
 assert.throws(()=>createCustomRole({actorSession:admin,name:"Duplicate",key:"scoped-viewer"},{filename}),/custom_role_key_exists/);
 assert.throws(()=>assignCustomRoleToUser({actorSession:admin,userId:admin.sub,roleId:role.id,scopeId:"sales"},{filename}),/self_role_assignment_forbidden/);
 const forged={...admin,sid:"00000000-0000-4000-8000-000000000000"};
 setCustomRolePermissions({actorSession:admin,roleId:role.id,permissions:["orders:read:scope"]},{filename});
 assert.throws(()=>assignCustomRoleToUser({actorSession:forged,userId:createUser(filename,"target"),roleId:role.id,scopeId:"sales"},{filename}),/forbidden/);
 assert.throws(()=>assignCustomRoleToUser({actorSession:admin,userId:createUser(filename,"target2"),roleId:role.id,scopeId:null},{filename}),/invalid_role_scope/);
}));
