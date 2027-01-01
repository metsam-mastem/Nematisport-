import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {assignCustomRoleToUser,revokeCustomRoleFromUser} from "@/lib/custom-role-store.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
export const runtime="nodejs";
type Context={params:Promise<{userId:string;roleId:string}>};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function sameOrigin(request:Request){const origin=request.headers.get("origin");if(!origin)return false;try{return new URL(origin).origin===new URL(request.url).origin;}catch{return false;}}
async function actor(request:Request){
 if(!sameOrigin(request))return {error:NextResponse.json({error:"invalid_origin"},{status:403})};
 const session=await getCurrentIdentitySession();
 if(!session)return {error:NextResponse.json({error:"unauthorized"},{status:401})};
 if(!authorizeAccess(session,"roles:assign"))return {error:NextResponse.json({error:"forbidden"},{status:403})};
 return {session};
}
function errorResponse(error:unknown){
 const code=error instanceof Error?error.message:"custom_role_assignment_failed";
 const known=["forbidden","invalid_role_scope","invalid_custom_role_assignment","identity_not_active","custom_role_not_found","custom_role_has_no_permissions","mixed_permission_scopes_not_supported","self_role_assignment_forbidden","self_role_revocation_forbidden"];
 const status=code==="forbidden"?403:code==="identity_not_active"||code==="custom_role_not_found"?404:known.includes(code)?422:503;
 return NextResponse.json({error:known.includes(code)?code:"custom_role_assignment_failed"},{status,headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:Request,{params}:Context){
 const auth=await actor(request);if("error" in auth)return auth.error;
 const {userId,roleId}=await params;if(!UUID.test(userId)||!UUID.test(roleId))return NextResponse.json({error:"invalid_assignment_target"},{status:422});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_assignment_input"},{status:422});
 const scopeId=(body as {scopeId?:unknown}).scopeId??null;
 if(scopeId!==null&&typeof scopeId!=="string")return NextResponse.json({error:"invalid_role_scope"},{status:422});
 try{
  const result=assignCustomRoleToUser({actorSession:auth.session,userId,roleId,scopeId});
  return NextResponse.json({assignment:result},{status:result.reused?200:201,headers:{"Cache-Control":"no-store"}});
 }catch(error){return errorResponse(error);}
}
export async function DELETE(request:Request,{params}:Context){
 const auth=await actor(request);if("error" in auth)return auth.error;
 const {userId,roleId}=await params;if(!UUID.test(userId)||!UUID.test(roleId))return NextResponse.json({error:"invalid_assignment_target"},{status:422});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_assignment_input"},{status:422});
 const scopeId=(body as {scopeId?:unknown}).scopeId??null;
 if(scopeId!==null&&typeof scopeId!=="string")return NextResponse.json({error:"invalid_role_scope"},{status:422});
 try{
  const revoked=revokeCustomRoleFromUser({actorSession:auth.session,userId,roleId,scopeId});
  return NextResponse.json({revoked},{headers:{"Cache-Control":"no-store"}});
 }catch(error){return errorResponse(error);}
}
