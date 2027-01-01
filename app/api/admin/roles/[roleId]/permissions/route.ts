import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {setCustomRolePermissions} from "@/lib/custom-role-store.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
export const runtime="nodejs";
type Context={params:Promise<{roleId:string}>};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function sameOrigin(request:Request){const origin=request.headers.get("origin");if(!origin)return false;try{return new URL(origin).origin===new URL(request.url).origin;}catch{return false;}}
export async function PUT(request:Request,{params}:Context){
 if(!sameOrigin(request))return NextResponse.json({error:"invalid_origin"},{status:403});
 const session=await getCurrentIdentitySession();
 if(!session)return NextResponse.json({error:"unauthorized"},{status:401});
 if(!authorizeAccess(session,"roles:assign"))return NextResponse.json({error:"forbidden"},{status:403});
 const {roleId}=await params;if(!UUID.test(roleId))return NextResponse.json({error:"invalid_custom_role_id"},{status:422});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body)||!Array.isArray((body as {permissions?:unknown}).permissions)||
   !(body as {permissions:unknown[]}).permissions.every((value)=>typeof value==="string"))
  return NextResponse.json({error:"invalid_permission_set"},{status:422});
 try{
  const result=setCustomRolePermissions({actorSession:session,roleId,permissions:(body as {permissions:string[]}).permissions});
  return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}});
 }catch(error){
  const code=error instanceof Error?error.message:"permission_update_failed";
  const known=["forbidden","invalid_permission_set","unknown_permission","critical_permission_requires_approval","self_scope_permission_not_assignable","mixed_permission_scopes_not_supported","custom_role_not_found"];
  const status=code==="forbidden"?403:code==="custom_role_not_found"?404:known.includes(code)?422:503;
  return NextResponse.json({error:known.includes(code)?code:"permission_update_failed"},{status,headers:{"Cache-Control":"no-store"}});
 }
}
