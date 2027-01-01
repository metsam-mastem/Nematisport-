import test from "node:test";
import assert from "node:assert/strict";
import {issueSessionToken,verifySessionToken,authorizeAccess,canEnterPortal,parseCookie,SESSION_COOKIE} from "./identity-access.mjs";
const secret="test-only-secret-with-at-least-thirty-two-characters", now=1800000000000;
const sessionFor=(role,scopeId=null,subject="user-1")=>verifySessionToken(issueSessionToken({subject,roleBindings:[{role,scopeId}]},secret,{now}),secret,{now:now+1000});
test("issues and verifies bounded signed sessions",()=>{
 const token=issueSessionToken({subject:"u1",roleBindings:[{role:"customer",scopeId:null}]},secret,{now});
 assert.equal(verifySessionToken(token,secret,{now:now+1000})?.sub,"u1");
 assert.equal(verifySessionToken(token,"wrong-secret-with-at-least-thirty-two-characters",{now}),null);
 assert.equal(verifySessionToken(token+"x",secret,{now}),null);
});
test("rejects malformed identities and expired sessions",()=>{
 assert.throws(()=>issueSessionToken({subject:"u1",roleBindings:[]},secret,{now}),/invalid_verified_identity/);
 assert.throws(()=>issueSessionToken({subject:"u1",roleBindings:[{role:"admin",scopeId:"x"}]},secret,{now}),/invalid_verified_identity/);
 assert.throws(()=>issueSessionToken({subject:"u1",roleBindings:[{role:"manager",scopeId:null}]},secret,{now}),/invalid_verified_identity/);
 assert.throws(()=>issueSessionToken({subject:"u1",roleBindings:[{role:"customer",scopeId:"sportswear"}]},secret,{now}),/invalid_verified_identity/);
 const token=issueSessionToken({subject:"u1",roleBindings:[{role:"customer",scopeId:null}]},secret,{now,ttlSeconds:60});
 assert.equal(verifySessionToken(token,secret,{now:now+61000}),null);
 assert.equal(verifySessionToken(token,secret.slice(0,8),{now}),null);
});
test("customers can access only their own records",()=>{
 const s=sessionFor("customer");
 assert.equal(authorizeAccess(s,"orders:read:self",{ownerId:"user-1"}),true);
 assert.equal(authorizeAccess(s,"orders:read:self",{ownerId:"user-2"}),false);
 assert.equal(authorizeAccess(s,"orders:read:any"),false);
});
test("managers are restricted to their assigned scope",()=>{
 const s=sessionFor("manager","sportswear");
 assert.equal(authorizeAccess(s,"orders:read:scope",{scopeId:"sportswear"}),true);
 assert.equal(authorizeAccess(s,"orders:read:scope",{scopeId:"print"}),false);
 assert.equal(authorizeAccess(s,"roles:assign",{scopeId:"sportswear"}),false);
});
test("admins enter both management portals; lower roles cannot",()=>{
 assert.equal(canEnterPortal(sessionFor("admin"),"admin"),true);
 assert.equal(canEnterPortal(sessionFor("admin"),"manager"),true);
 assert.equal(canEnterPortal(sessionFor("manager","sportswear"),"manager"),true);
 assert.equal(canEnterPortal(sessionFor("manager","sportswear"),"admin"),false);
 assert.equal(canEnterPortal(sessionFor("customer"),"manager"),false);
 assert.equal(canEnterPortal(null,"account"),false);
});
test("parses only the selected cookie and rejects malformed encoding",()=>{
 assert.equal(parseCookie("a=1; "+SESSION_COOKIE+"=abc%2Edef"),"abc.def");
 assert.equal(parseCookie("other=abc"),null);
 assert.equal(parseCookie(SESSION_COOKIE+"=%E0%A4%A"),null);
});

test("custom permission grants are scope-bound and reject critical catalog entries",()=>{
 const scoped={sub:"staff-1",roleBindings:[{role:"customer",scopeId:null}],permissionGrants:[
  {permissionKey:"orders:read:scope",scopeId:"sportswear"},
  {permissionKey:"finance:journal:post",scopeId:null}
 ]};
 assert.equal(authorizeAccess(scoped,"orders:read:scope",{scopeId:"sportswear"}),true);
 assert.equal(authorizeAccess(scoped,"orders:read:scope",{scopeId:"print"}),false);
 assert.equal(authorizeAccess(scoped,"finance:journal:post"),false);
 assert.equal(authorizeAccess(scoped,"roles:assign"),false);
});

test("scoped custom manager roles can enter the manager portal without globalizing data access",()=>{
 const s={sub:"staff-1",roleBindings:[{role:"customer",scopeId:null}],permissionGrants:[
  {permissionKey:"portal:manager:view",scopeId:"sportswear"},
  {permissionKey:"orders:read:scope",scopeId:"sportswear"}
 ]};
 assert.equal(canEnterPortal(s,"manager"),true);
 assert.equal(authorizeAccess(s,"orders:read:scope",{scopeId:"print"}),false);
 assert.equal(canEnterPortal(s,"admin"),false);
});
