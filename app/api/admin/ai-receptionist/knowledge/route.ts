import {NextResponse} from "next/server";
import {openLocalDatabase} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {createKnowledgeSource,listKnowledgeSources,initializeAiReceptionistSchema} from "@/lib/ai-receptionist/store.mjs";
import {requireAdmin,validateSameOrigin} from "@/lib/ai-receptionist/http.mjs";
export const runtime="nodejs";
export async function GET(request:Request){
 const access=await requireAdmin();if(access.response)return access.response;
 const db=openLocalDatabase();initializeAiReceptionistSchema(db);
 return NextResponse.json({sources:listKnowledgeSources(db,{status:new URL(request.url).searchParams.get("status"),limit:100})},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:Request){
 if(!validateSameOrigin(request))return NextResponse.json({error:"invalid_origin"},{status:403});
 const access=await requireAdmin();if(access.response)return access.response;
 let body:unknown;try{body=await readJsonBody(request,256*1024);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_payload"},{status:422});
 const input=body as Record<string,unknown>,db=openLocalDatabase();initializeAiReceptionistSchema(db);
 try{return NextResponse.json({source:createKnowledgeSource(db,{title:input.title,category:input.category,content:input.content,sourceUri:input.sourceUri},access.session.sub)},{status:201,headers:{"Cache-Control":"no-store"}});}
 catch(error){const code=error instanceof Error?error.message:"knowledge_import_failed";return NextResponse.json({error:code.startsWith("invalid_knowledge_")?code:"knowledge_import_failed"},{status:422});}
}
