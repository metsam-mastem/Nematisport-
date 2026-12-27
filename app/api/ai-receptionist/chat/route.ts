import {NextResponse} from "next/server";
import {openLocalDatabase,consumeRateLimit} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {getCurrentIdentitySession} from "@/lib/identity-server";
import {initializeAiReceptionistSchema,createConversation,getConversation,appendConversationMessage,listConversationMessages,updateConversationIntent,searchApprovedKnowledge} from "@/lib/ai-receptionist/store.mjs";
import {buildAgentSystemPrompt,classifyVisitorIntent} from "@/lib/ai-receptionist/domain.mjs";
import {generateAiReply} from "@/lib/ai-receptionist/provider.mjs";
import {issueVisitorToken,verifyVisitorToken,VISITOR_COOKIE,VISITOR_TTL_SECONDS} from "@/lib/ai-receptionist/visitor-session.mjs";
import {validateSameOrigin} from "@/lib/ai-receptionist/http.mjs";
export const runtime="nodejs";
function cookieValue(header:string|null,name:string){if(!header)return null;for(const part of header.split(";")){const i=part.indexOf("=");if(i>=0&&part.slice(0,i).trim()===name){try{return decodeURIComponent(part.slice(i+1).trim());}catch{return null;}}}return null;}
function withVisitorCookie(response:NextResponse,token:string){response.cookies.set(VISITOR_COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:VISITOR_TTL_SECONDS});return response;}
export async function POST(request:Request){
 if(!validateSameOrigin(request))return NextResponse.json({error:"invalid_origin"},{status:403});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_payload"},{status:422});
 const input=body as Record<string,unknown>,message=typeof input.message==="string"?input.message.trim():"";
 if(!message||message.length>4000)return NextResponse.json({error:"invalid_message"},{status:422});
 const secret=process.env.NEMATISPORT_AI_VISITOR_SECRET;
 if(!secret||secret.length<32)return NextResponse.json({error:"ai_receptionist_not_configured"},{status:503});
 let token=cookieValue(request.headers.get("cookie"),VISITOR_COOKIE),visitorHash=verifyVisitorToken(token??"",secret);
 if(!visitorHash){token=issueVisitorToken(secret);visitorHash=verifyVisitorToken(token,secret);}
 if(!token||!visitorHash)return NextResponse.json({error:"ai_receptionist_not_configured"},{status:503});
 const db=openLocalDatabase();initializeAiReceptionistSchema(db);
 let activeConversationId:string|null=null;
 try{
  if(!consumeRateLimit("ai_receptionist_chat",visitorHash!,24,900000))return withVisitorCookie(NextResponse.json({error:"rate_limit_exceeded"},{status:429}),token!);
  const session=await getCurrentIdentitySession();let conversation:{id:string}|null=null;
  if(typeof input.conversationId==="string"&&input.conversationId.length<=80){
   conversation=getConversation(db,input.conversationId,visitorHash!);
   if(!conversation)return withVisitorCookie(NextResponse.json({error:"conversation_not_found"},{status:404}),token!);
  }else{
   if(input.consent!==true)return withVisitorCookie(NextResponse.json({error:"conversation_consent_required"},{status:428}),token!);
   conversation=createConversation(db,{visitorKeyHash:visitorHash!,customerUserId:session?.sub??null,language:input.language==="en"?"en":"fa",consent:true});
  }
  activeConversationId=conversation.id;
  appendConversationMessage(db,{conversationId:conversation.id,role:"visitor",content:message});
  const intent=classifyVisitorIntent(message);updateConversationIntent(db,conversation.id,intent);
  const knowledge=searchApprovedKnowledge(db,message,5);
  const history=listConversationMessages(db,conversation.id,8).map(item=>({role:item.role==="assistant"?"assistant" as const:"user" as const,content:item.content.slice(-4000)}));
  const result=await generateAiReply({messages:[{role:"system",content:buildAgentSystemPrompt({knowledge,intent})},...history]});
  appendConversationMessage(db,{conversationId:conversation.id,role:"assistant",content:result.text,sourceIds:[...new Set(knowledge.map(item=>item.source_id))]});
  return withVisitorCookie(NextResponse.json({conversationId:conversation.id,reply:result.text,intent,sources:knowledge.map(item=>({id:item.source_id,title:item.title})),model:result.model},{headers:{"Cache-Control":"no-store"}}),token!);
 }catch(error){
  const code=error instanceof Error?error.message:"ai_receptionist_unavailable";
  const status=code==="ai_provider_not_configured"?503:code.startsWith("ai_provider_http_")?502:503;
  return withVisitorCookie(NextResponse.json({error:code==="ai_provider_not_configured"?code:"ai_receptionist_unavailable",conversationId:activeConversationId},{status,headers:{"Cache-Control":"no-store"}}),token!);
 }
}
