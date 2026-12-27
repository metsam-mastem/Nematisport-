import {NextResponse} from "next/server";
import {openLocalDatabase} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {initializeAiReceptionistSchema,reviewKnowledgeSource} from "@/lib/ai-receptionist/store.mjs";
import {requireAdmin,validateSameOrigin} from "@/lib/ai-receptionist/http.mjs";
export const runtime="nodejs";
type Context={params:Promise<{sourceId:string}>};
export async function POST(request:Request,{params}:Context){
 if(!validateSameOrigin(request))return NextResponse.json({error:"invalid_origin"},{status:403});
 const access=await requireAdmin();if(access.response)return access.response;
 const {sourceId}=await params;if(!/^[0-9a-f-]{36}$/i.test(sourceId))return NextResponse.json({error:"invalid_id"},{status:422});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_payload"},{status:422});
 const input=body as Record<string,unknown>,db=openLocalDatabase();initializeAiReceptionistSchema(db);
 try{return NextResponse.json({source:reviewKnowledgeSource(db,sourceId,String(input.decision??""),access.session.sub,typeof input.note==="string"?input.note:null)},{headers:{"Cache-Control":"no-store"}});}
 catch(error){const code=error instanceof Error?error.message:"knowledge_review_failed";return NextResponse.json({error:code==="invalid_knowledge_decision"?code:"knowledge_review_failed"},{status:422});}
}
