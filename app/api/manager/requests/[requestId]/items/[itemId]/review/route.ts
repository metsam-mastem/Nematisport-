import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {updateManagerRequestItemReview} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
export const runtime="nodejs";
type Context={params:Promise<{requestId:string;itemId:string}>};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function POST(request:Request,{params}:Context){
 const origin=request.headers.get("origin");
 try{if(!origin||new URL(origin).origin!==new URL(request.url).origin)return NextResponse.json({error:"invalid_origin"},{status:403});}catch{return NextResponse.json({error:"invalid_origin"},{status:403});}
 const session=await getCurrentIdentitySession();
 if(!session)return NextResponse.json({error:"unauthorized"},{status:401});
 const scopes=session.roleBindings.filter(b=>b.role==="manager").map(b=>b.scopeId).filter((s):s is string=>typeof s==="string"&&s.length>0);
 if(!scopes.some(scope=>authorizeAccess(session,"orders:update:scope",{scopeId:scope})))return NextResponse.json({error:"forbidden"},{status:403});
 const {requestId,itemId}=await params;
 if(!UUID.test(requestId)||!UUID.test(itemId))return NextResponse.json({error:"invalid_id"},{status:422});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_review_input"},{status:422});
 const value=body as {status?:unknown;note?:unknown};
 if(value.status!=="accepted"&&value.status!=="rejected")return NextResponse.json({error:"invalid_review_status"},{status:422});
 if(value.note!==undefined&&value.note!==null&&(typeof value.note!=="string"||value.note.length>1000))return NextResponse.json({error:"invalid_manager_note"},{status:422});
 try{return NextResponse.json(updateManagerRequestItemReview(requestId,itemId,value.status,value.note as string|null|undefined,scopes,session.sub),{headers:{"Cache-Control":"no-store"}});}
 catch(error){const code=error instanceof Error?error.message:"review_failed";const status=code==="forbidden_scope"?403:code==="request_item_not_found"?404:code.startsWith("invalid_")?409:503;return NextResponse.json({error:status===503?"review_failed":code},{status});}
}
