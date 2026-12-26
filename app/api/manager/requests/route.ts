import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listManagerCheckoutRequests} from "@/lib/local-db.mjs";
export const runtime="nodejs";
export async function GET(){
 const session=await getCurrentIdentitySession();
 if(!session)return NextResponse.json({error:"unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}});
 const scopes=session.roleBindings.filter(b=>b.role==="manager"&&typeof b.scopeId==="string").map(b=>b.scopeId);
 if(!scopes.some(scope=>authorizeAccess(session,"orders:read:scope",{scopeId:scope})))return NextResponse.json({error:"forbidden"},{status:403,headers:{"Cache-Control":"no-store"}});
 return NextResponse.json({requests:listManagerCheckoutRequests(scopes)},{headers:{"Cache-Control":"no-store"}});
}
