import {NextResponse} from "next/server";
import {openLocalDatabase,consumeRateLimit} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {initializeAiReceptionistSchema,getConversation,createSupportTicket} from "@/lib/ai-receptionist/store.mjs";
import {verifyVisitorToken,VISITOR_COOKIE} from "@/lib/ai-receptionist/visitor-session.mjs";
import {validateSameOrigin} from "@/lib/ai-receptionist/http.mjs";
export const runtime="nodejs";
function cookieValue(header:string|null,name:string){if(!header)return null;for(const part of header.split(";")){const i=part.indexOf("=");if(i>=0&&part.slice(0,i).trim()===name){try{return decodeURIComponent(part.slice(i+1).trim());}catch{return null;}}}return null;}
export async function POST(request:Request){
 if(!validateSameOrigin(request))return NextResponse.json({error:"invalid_origin"},{status:403});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_payload"},{status:422});
 const input=body as Record<string,unknown>,secret=process.env.NEMATISPORT_AI_VISITOR_SECRET,token=cookieValue(request.headers.get("cookie"),VISITOR_COOKIE);
 const visitorHash=secret?verifyVisitorToken(token,secret):null,db=openLocalDatabase();initializeAiReceptionistSchema(db);
 try{
  if(!consumeRateLimit("ai_receptionist_ticket",visitorHash??"anonymous",5,900000))return NextResponse.json({error:"rate_limit_exceeded"},{status:429});
  let conversationId:string|null=null;
  if(typeof input.conversationId==="string"){
   if(!visitorHash||!getConversation(db,input.conversationId,visitorHash))return NextResponse.json({error:"conversation_not_found"},{status:404});
   conversationId=input.conversationId;
  }
  const session=await getCurrentIdentitySession(),category=typeof input.category==="string"?input.category:"general";
  const scopeId=({custom_manufacturing:"sportswear",sportswear:"sportswear",commercial_printing:"print",printing:"print",wholesale:"wholesale"} as Record<string,string>)[category]??null;
  const ticket=createSupportTicket(db,{customerName:input.customerName,contact:input.contact,subject:input.subject,description:input.description,category,priority:input.priority,consent:input.consent===true,conversationId,customerUserId:session?.sub??null,scopeId});
  return NextResponse.json({accepted:true,...ticket},{status:201,headers:{"Cache-Control":"no-store"}});
 }catch(error){
  const code=error instanceof Error?error.message:"ticket_creation_failed",validation=code.startsWith("invalid_ticket_")||code==="ticket_consent_required";
  return NextResponse.json({error:validation?code:"ticket_creation_failed"},{status:validation?422:503});
 }
}
