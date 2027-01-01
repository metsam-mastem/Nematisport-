import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {createCustomRole,listCustomRoles} from "@/lib/custom-role-store.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
export const runtime="nodejs";
function sameOrigin(request:Request){const origin=request.headers.get("origin");if(!origin)return false;try{return new URL(origin).origin===new URL(request.url).origin;}catch{return false;}}
function errorResponse(error:unknown){
 const code=error instanceof Error?error.message:"custom_role_operation_failed";
 const known=["forbidden","invalid_custom_role_name","invalid_custom_role_key","invalid_custom_role_description","custom_role_key_exists"];
 const status=code==="forbidden"?403:code==="custom_role_key_exists"?409:known.includes(code)?422:503;
 return NextResponse.json({error:known.includes(code)?code:"custom_role_operation_failed"},{status,headers:{"Cache-Control":"no-store"}});
}
async function actor(request:Request,permission:"roles:read"|"roles:assign",requireSameOrigin=true){
 if(requireSameOrigin&&!sameOrigin(request))return {error:NextResponse.json({error:"invalid_origin"},{status:403})};
 const session=await getCurrentIdentitySession();
 if(!session)return {error:NextResponse.json({error:"unauthorized"},{status:401})};
 if(!authorizeAccess(session,permission))return {error:NextResponse.json({error:"forbidden"},{status:403})};
 return {session};
}
export async function GET(request:Request){
 const auth=await actor(request,"roles:read",false);if("error" in auth)return auth.error;
 try{return NextResponse.json({roles:listCustomRoles({actorSession:auth.session})},{headers:{"Cache-Control":"no-store"}});}
 catch(error){return errorResponse(error);}
}
export async function POST(request:Request){
 const auth=await actor(request,"roles:assign");if("error" in auth)return auth.error;
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_custom_role_input"},{status:422});
 const value=body as {name?:unknown;key?:unknown;description?:unknown};
 if(typeof value.name!=="string"||typeof value.key!=="string"||
   (value.description!==undefined&&value.description!==null&&typeof value.description!=="string"))
  return NextResponse.json({error:"invalid_custom_role_input"},{status:422});
 try{
  const role=createCustomRole({actorSession:auth.session,name:value.name,key:value.key,description:value.description as string|null|undefined});
  return NextResponse.json({role},{status:201,headers:{"Cache-Control":"no-store"}});
 }catch(error){return errorResponse(error);}
}
