import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listIdentityAuditEvents} from "@/lib/identity-store.mjs";
export const runtime="nodejs";
export async function GET(request:Request){
 const session=await getCurrentIdentitySession();
 if(!session)return NextResponse.json({error:"unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}});
 if(!authorizeAccess(session,"audit:read"))return NextResponse.json({error:"forbidden"},{status:403,headers:{"Cache-Control":"no-store"}});
 const url=new URL(request.url),limitRaw=Number(url.searchParams.get("limit")??50),offsetRaw=Number(url.searchParams.get("offset")??0);
 const limit=Number.isFinite(limitRaw)?Math.max(1,Math.min(Math.floor(limitRaw),100)):50;
 const offset=Number.isFinite(offsetRaw)?Math.max(0,Math.floor(offsetRaw)):0;
 return NextResponse.json({events:listIdentityAuditEvents({limit,offset})},{headers:{"Cache-Control":"no-store"}});
}
