import {NextResponse} from "next/server";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {updateManagerInquiryStatus} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
export const runtime="nodejs";
type Context={params:Promise<{inquiryId:string}>};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUSES=new Set(["in_review","quoted","accepted","rejected","completed"]);
export async function POST(request:Request,{params}:Context){
 const origin=request.headers.get("origin");
 try{if(!origin||new URL(origin).origin!==new URL(request.url).origin)return NextResponse.json({error:"invalid_origin"},{status:403});}catch{return NextResponse.json({error:"invalid_origin"},{status:403});}
 const session=await getCurrentIdentitySession();if(!session)return NextResponse.json({error:"unauthorized"},{status:401});
 const scopes=session.roleBindings.filter(b=>b.role==="manager").map(b=>b.scopeId).filter((s):s is string=>typeof s==="string"&&s.length>0);
 if(!scopes.some(scope=>authorizeAccess(session,"inquiries:update:scope",{scopeId:scope})))return NextResponse.json({error:"forbidden"},{status:403});
 const {inquiryId}=await params;if(!UUID.test(inquiryId))return NextResponse.json({error:"invalid_id"},{status:422});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_status_input"},{status:422});
 const value=body as {status?:unknown;note?:unknown};
 if(typeof value.status!=="string"||!STATUSES.has(value.status))return NextResponse.json({error:"invalid_inquiry_status"},{status:422});
 if(value.note!==undefined&&value.note!==null&&(typeof value.note!=="string"||value.note.length>1000))return NextResponse.json({error:"invalid_manager_note"},{status:422});
 try{return NextResponse.json(updateManagerInquiryStatus(inquiryId,value.status as "in_review"|"quoted"|"accepted"|"rejected"|"completed",value.note as string|null|undefined,scopes,session.sub),{headers:{"Cache-Control":"no-store"}});}
 catch(error){const code=error instanceof Error?error.message:"inquiry_update_failed";const status=code==="forbidden_scope"?403:code==="inquiry_not_found"?404:code==="invalid_inquiry_transition"?409:503;return NextResponse.json({error:status===503?"inquiry_update_failed":code},{status});}
}
