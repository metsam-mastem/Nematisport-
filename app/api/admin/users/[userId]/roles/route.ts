import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {assignIdentityRole,revokeIdentityRole} from "@/lib/identity-store.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
export const runtime="nodejs";
type Context={params:Promise<{userId:string}>};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function sameOrigin(request:Request){const origin=request.headers.get("origin");if(!origin)return false;try{return new URL(origin).origin===new URL(request.url).origin;}catch{return false;}}
function errorResponse(error:unknown){
 const code=error instanceof Error?error.message:"role_operation_failed";
 const status=code==="forbidden"?403:code==="identity_not_active"?404:code==="admin_bootstrap_required"?409:code==="invalid_role"||code==="invalid_role_scope"?422:code.includes("self_role")?409:503;
 return NextResponse.json({error:code==="forbidden"||code==="identity_not_active"||code==="admin_bootstrap_required"||code==="invalid_role"||code==="invalid_role_scope"||code.includes("self_role")?code:"role_operation_failed"},{status,headers:{"Cache-Control":"no-store"}});
}
async function actor(request:Request,permission:string){
 if(!sameOrigin(request))return {error:NextResponse.json({error:"invalid_origin"},{status:403})};
 const session=await getCurrentIdentitySession();
 if(!session)return {error:NextResponse.json({error:"unauthorized"},{status:401})};
 if(!authorizeAccess(session,permission))return {error:NextResponse.json({error:"forbidden"},{status:403})};
 return {session};
}
export async function POST(request:Request,{params}:Context){
 const auth=await actor(request,"roles:assign");if("error" in auth)return auth.error;
 const {userId}=await params;if(!UUID.test(userId))return NextResponse.json({error:"invalid_user_id"},{status:422});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_role_input"},{status:422});
 const value=body as {role?:unknown;scopeId?:unknown};
 if(value.role!=="customer"&&value.role!=="manager"&&value.role!=="admin")return NextResponse.json({error:"invalid_role"},{status:422});
 const scopeId=value.scopeId===undefined?null:value.scopeId;
 if(scopeId!==null&&typeof scopeId!=="string")return NextResponse.json({error:"invalid_role_scope"},{status:422});
 try{
  const result=assignIdentityRole({actorSession:auth.session,userId,role:value.role,scopeId});
  return NextResponse.json({roleBinding:result},{status:result.reused?200:201,headers:{"Cache-Control":"no-store"}});
 }catch(error){return errorResponse(error);}
}
export async function DELETE(request:Request,{params}:Context){
 const auth=await actor(request,"roles:revoke");if("error" in auth)return auth.error;
 const {userId}=await params;if(!UUID.test(userId))return NextResponse.json({error:"invalid_user_id"},{status:422});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_role_input"},{status:422});
 const value=body as {role?:unknown;scopeId?:unknown};
 if(value.role!=="customer"&&value.role!=="manager"&&value.role!=="admin")return NextResponse.json({error:"invalid_role"},{status:422});
 const scopeId=value.scopeId===undefined?null:value.scopeId;
 if(scopeId!==null&&typeof scopeId!=="string")return NextResponse.json({error:"invalid_role_scope"},{status:422});
 try{
  const revoked=revokeIdentityRole({actorSession:auth.session,userId,role:value.role,scopeId});
  return NextResponse.json({revoked},{headers:{"Cache-Control":"no-store"}});
 }catch(error){return errorResponse(error);}
}
