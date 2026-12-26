import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listManagerInquiries} from "@/lib/local-db.mjs";
export const runtime="nodejs";
export async function GET(){
 const session=await getCurrentIdentitySession();
 if(!session)return NextResponse.json({error:"unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}});
 const scopes=session.roleBindings.filter(b=>b.role==="manager"&&typeof b.scopeId==="string").map(b=>b.scopeId);
 if(!scopes.some(scope=>authorizeAccess(session,"inquiries:read:scope",{scopeId:scope})))return NextResponse.json({error:"forbidden"},{status:403,headers:{"Cache-Control":"no-store"}});
 return NextResponse.json({inquiries:listManagerInquiries(scopes)},{headers:{"Cache-Control":"no-store"}});
}
