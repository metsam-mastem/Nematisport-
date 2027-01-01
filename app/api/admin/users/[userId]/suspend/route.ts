import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {suspendIdentityUser} from "@/lib/identity-store.mjs";
export const runtime="nodejs";
type Context={params:Promise<{userId:string}>};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function POST(request:Request,{params}:Context){
 const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
 const origin=request.headers.get("origin");
 try{if(!origin||new URL(origin).origin!==new URL(request.url).origin)return json({error:"invalid_origin"},403);}catch{return json({error:"invalid_origin"},403);}
 const session=await getCurrentIdentitySession();
 if(!session)return json({error:"unauthorized"},401);
 if(!authorizeAccess(session,"account:suspend"))return json({error:"forbidden"},403);
 const {userId}=await params;
 if(!UUID.test(userId))return json({error:"invalid_user_id"},422);
 try{return json({suspended:suspendIdentityUser(userId,session)});}
 catch(error){const code=error instanceof Error?error.message:"suspension_failed";const status=code==="forbidden"?403:code==="identity_not_found"?404:code==="self_suspension_forbidden"?409:503;return json({error:status===503?"suspension_failed":code},status);}
}
