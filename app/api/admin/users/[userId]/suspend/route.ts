import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {suspendIdentityUser} from "@/lib/identity-store.mjs";
export const runtime="nodejs";
type Context={params:Promise<{userId:string}>};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{12}$/i;
export async function POST(request:Request,{params}:Context){
 const origin=request.headers.get("origin");
 try{if(!origin||new URL(origin).origin!==new URL(request.url).origin)return NextResponse.json({error:"invalid_origin"},{status:403});}catch{return NextResponse.json({error:"invalid_origin"},{status:403});}
 const session=await getCurrentIdentitySession();
 if(!session)return NextResponse.json({error:"unauthorized"},{status:401});
 if(!authorizeAccess(session,"account:suspend"))return NextResponse.json({error:"forbidden"},{status:403});
 const routeParams=await params;
 const pathSegments=new URL(request.url).pathname.split("/").filter(Boolean);
 const pathUserId=pathSegments.at(-2);
 const userId=typeof routeParams?.userId==="string"&&UUID.test(routeParams.userId)?routeParams.userId:pathUserId;
 if(typeof userId!=="string"||!UUID.test(userId))return NextResponse.json({error:"invalid_user_id",debug:{pathname:new URL(request.url).pathname,paramKeys:Object.keys(routeParams??{}),pathSegmentCount:pathSegments.length,pathCandidateValid:typeof pathUserId==="string"&&UUID.test(pathUserId),routeParamValid:typeof routeParams?.userId==="string"&&UUID.test(routeParams.userId)}},{status:422});
 try{return NextResponse.json({suspended:suspendIdentityUser(userId,session)},{headers:{"Cache-Control":"no-store"}});}
 catch(error){const code=error instanceof Error?error.message:"suspension_failed";const status=code==="forbidden"?403:code==="identity_not_found"?404:code==="self_suspension_forbidden"?409:503;return NextResponse.json({error:status===503?"suspension_failed":code},{status});}
}
