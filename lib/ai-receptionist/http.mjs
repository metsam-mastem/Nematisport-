import {NextResponse} from "next/server";
import {authorizeAccess} from "../identity-access.mjs";
import {getCurrentIdentitySession} from "../identity-server";
export function validateSameOrigin(request){
 const origin=request.headers.get("origin");if(!origin)return true;
 try{return new URL(origin).origin===new URL(request.url).origin;}catch{return false;}
}
export async function requireAdmin(){
 const session=await getCurrentIdentitySession();
 if(!session)return {response:NextResponse.json({error:"unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}})};
 if(!authorizeAccess(session,"portal:admin:view"))return {response:NextResponse.json({error:"forbidden"},{status:403,headers:{"Cache-Control":"no-store"}})};
 return {session};
}
