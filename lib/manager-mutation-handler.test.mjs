import test from "node:test";
import assert from "node:assert/strict";
import {createManagerMutationHandler,isUuid} from "./manager-mutation-handler.mjs";

const params={requestId:"123e4567-e89b-42d3-a456-426614174000",itemId:"123e4567-e89b-42d3-a456-426614174001"};
const request=(origin="https://app.example.test")=>new Request("https://app.example.test/api/manager/test",{method:"POST",headers:{...(origin===null?{}:{origin}),"content-type":"application/json"},body:JSON.stringify({status:"accepted"})});
const manager={sub:"manager-1",roleBindings:[{role:"manager",scopeId:"sportswear"}]};
const customer={sub:"customer-1",roleBindings:[{role:"customer",scopeId:null}]};
function config(overrides={}) {
  const calls={session:0,execute:[]};
  const base={
    permission:"orders:update:scope",
    getSession:async()=>{calls.session++;return manager;},
    authorizeAccess:(session,permission,{scopeId})=>session.roleBindings.some(b=>b.role==="manager"&&b.scopeId===scopeId&&permission==="orders:update:scope"),
    getParams:async()=>params,
    validParams:p=>Object.values(p).every(isUuid),
    readBody:async req=>req.json(),
    validateBody:value=>value&&typeof value==="object"&&!Array.isArray(value)&&value.status==="accepted"?null:"invalid_input",
    execute:async input=>{calls.execute.push(input);return {ok:true};},
    mapError:error=>({status:503,error:"mutation_failed"})
  };
  return {handler:createManagerMutationHandler({...base,...overrides}),calls};
}

test("UUID validation rejects malformed identifiers",()=>{
  assert.equal(isUuid(params.requestId),true);
  assert.equal(isUuid("../admin"),false);
  assert.equal(isUuid(null),false);
});

test("rejects missing and cross-origin Origin before reading session",async()=>{
  for(const origin of [null,"https://evil.example.test"]){
    const {handler,calls}=config();
    const response=await handler(request(origin),{});
    assert.equal(response.status,403);
    assert.deepEqual(await response.json(),{error:"invalid_origin"});
    assert.equal(calls.session,0);
  }
});

test("returns 401 for anonymous caller",async()=>{
  const {handler,calls}=config({getSession:async()=>null});
  const response=await handler(request(),{});
  assert.equal(response.status,401);
  assert.deepEqual(await response.json(),{error:"unauthorized"});
  assert.equal(calls.execute.length,0);
});

test("returns 403 for authenticated customer without manager scope",async()=>{
  const {handler,calls}=config({getSession:async()=>customer});
  const response=await handler(request(),{});
  assert.equal(response.status,403);
  assert.deepEqual(await response.json(),{error:"forbidden"});
  assert.equal(calls.execute.length,0);
});

test("passes only server-derived actor and manager scopes to mutation",async()=>{
  const {handler,calls}=config();
  const response=await handler(request(),{});
  assert.equal(response.status,200);
  assert.equal(response.headers.get("cache-control"),"no-store");
  assert.deepEqual(calls.execute[0].scopes,["sportswear"]);
  assert.equal(calls.execute[0].session.sub,"manager-1");
  assert.deepEqual(calls.execute[0].params,params);
});

test("rejects invalid route identifiers and body before mutation",async()=>{
  const invalidId=config({getParams:async()=>({requestId:"bad",itemId:params.itemId})});
  assert.equal((await invalidId.handler(request(),{})).status,422);
  assert.equal(invalidId.calls.execute.length,0);
  const invalidBody=config({validateBody:()=> "invalid_review_status"});
  const response=await invalidBody.handler(request(),{});
  assert.equal(response.status,422);
  assert.deepEqual(await response.json(),{error:"invalid_review_status"});
  assert.equal(invalidBody.calls.execute.length,0);
});

test("maps database scope and transition failures without leaking unknown errors",async()=>{
  const {handler}=config({execute:async()=>{throw new Error("forbidden_scope");},mapError:error=>error.message==="forbidden_scope"?{status:403,error:"forbidden_scope"}:{status:503,error:"mutation_failed"}});
  const response=await handler(request(),{});
  assert.equal(response.status,403);
  assert.deepEqual(await response.json(),{error:"forbidden_scope"});
});

test("returns generic failure for unexpected mutation exceptions",async()=>{
  const {handler}=config({execute:async()=>{throw new Error("sqlite internal details");}});
  const response=await handler(request(),{});
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{error:"mutation_failed"});
});
