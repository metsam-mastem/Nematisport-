import {NextResponse} from "next/server";
import {openLocalDatabase,consumeRateLimit,saveOrderInquiry} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {validateOrderInquiry} from "@/lib/order-inquiry.mjs";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {initializeAiReceptionistSchema,getConversation} from "@/lib/ai-receptionist/store.mjs";
import {verifyVisitorToken,VISITOR_COOKIE} from "@/lib/ai-receptionist/visitor-session.mjs";
import {validateSameOrigin} from "@/lib/ai-receptionist/http.mjs";
export const runtime="nodejs";
function cookieValue(header:string|null,name:string){if(!header)return null;for(const part of header.split(";")){const i=part.indexOf("=");if(i>=0&&part.slice(0,i).trim()===name){try{return decodeURIComponent(part.slice(i+1).trim());}catch{return null;}}}return null;}
export async function POST(request:Request){
 if(!validateSameOrigin(request))return NextResponse.json({error:"invalid_origin"},{status:403});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_payload"},{status:422});
 const input=body as Record<string,unknown>;
 if(input.consent!==true)return NextResponse.json({error:"enquiry_consent_required"},{status:428});
 const secret=process.env.NEMATISPORT_AI_VISITOR_SECRET,token=cookieValue(request.headers.get("cookie"),VISITOR_COOKIE);
 const visitorHash=secret?verifyVisitorToken(token,secret):null;
 let conversationId:string|null=null;
 const db=openLocalDatabase();initializeAiReceptionistSchema(db);
 try{
  if(!consumeRateLimit("ai_receptionist_enquiry",visitorHash??"anonymous",5,900000))return NextResponse.json({error:"rate_limit_exceeded"},{status:429});
  if(typeof input.conversationId==="string"){
   if(!visitorHash||!getConversation(db,input.conversationId,visitorHash))return NextResponse.json({error:"conversation_not_found"},{status:404});
   conversationId=input.conversationId;
  }
  const validated=validateOrderInquiry(input);
  if(!validated.ok||!validated.value)return NextResponse.json({error:validated.error??"invalid_inquiry"},{status:422});
  const session=await getCurrentIdentitySession();
  if(session&&!authorizeAccess(session,"inquiries:create:self",{ownerId:session.sub}))return NextResponse.json({error:"forbidden"},{status:403});
  const saved=saveOrderInquiry(validated.value,undefined,session?.sub??null,conversationId,true);
  return NextResponse.json({accepted:true,inquiryId:saved.id,createdAt:saved.created_at},{status:201,headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"enquiry_creation_failed"},{status:503});}
}
