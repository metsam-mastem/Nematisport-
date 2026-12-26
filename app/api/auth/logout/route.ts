import {NextResponse} from "next/server";
import {cookies} from "next/headers";
import {SESSION_COOKIE} from "@/lib/identity-access.mjs";
import {revokeIdentitySession} from "@/lib/identity-store.mjs";
export const runtime="nodejs";
export async function POST(request:Request){
 const origin=request.headers.get("origin");
 if(origin){try{if(new URL(origin).origin!==new URL(request.url).origin)return NextResponse.json({error:"invalid_origin"},{status:403});}catch{return NextResponse.json({error:"invalid_origin"},{status:403});}}
 const jar=await cookies(),token=jar.get(SESSION_COOKIE)?.value;if(token)revokeIdentitySession(token);
 const response=NextResponse.json({signedOut:true},{headers:{"Cache-Control":"no-store"}});
 response.cookies.set(SESSION_COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0});return response;
}
