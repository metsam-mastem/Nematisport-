import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listIdentityUsers} from "@/lib/identity-store.mjs";
export const runtime="nodejs";
export async function GET(request:Request){
 const session=await getCurrentIdentitySession();
 if(!session)return NextResponse.json({error:"unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}});
 if(!authorizeAccess(session,"roles:read"))return NextResponse.json({error:"forbidden"},{status:403,headers:{"Cache-Control":"no-store"}});
 const url=new URL(request.url),rawLimit=Number(url.searchParams.get("limit")??50),rawOffset=Number(url.searchParams.get("offset")??0);
 const limit=Number.isFinite(rawLimit)?Math.max(1,Math.min(Math.floor(rawLimit),100)):50;
 const offset=Number.isFinite(rawOffset)?Math.max(0,Math.floor(rawOffset)):0;
 const rows=listIdentityUsers({limit:limit+1,offset,query:url.searchParams.get("q")??undefined});
 const hasMore=rows.length>limit;
 return NextResponse.json({users:rows.slice(0,limit),nextOffset:hasMore?offset+limit:null},{headers:{"Cache-Control":"no-store"}});
}
