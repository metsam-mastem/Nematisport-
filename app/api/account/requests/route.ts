import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {listCustomerCheckoutRequests} from "@/lib/local-db.mjs";
export const runtime="nodejs";
export async function GET(){
 const session=await getCurrentIdentitySession();
 if(!session)return NextResponse.json({error:"unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}});
 if(!authorizeAccess(session,"orders:read:self",{ownerId:session.sub}))return NextResponse.json({error:"forbidden"},{status:403,headers:{"Cache-Control":"no-store"}});
 return NextResponse.json({requests:listCustomerCheckoutRequests(session.sub)},{headers:{"Cache-Control":"no-store"}});
}
