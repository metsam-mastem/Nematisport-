import {NextResponse} from "next/server";
import {openLocalDatabase} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {initializeAiReceptionistSchema,updateSupportTicketStatus} from "@/lib/ai-receptionist/store.mjs";
import {requireAdmin,validateSameOrigin} from "@/lib/ai-receptionist/http.mjs";
export const runtime="nodejs";
type Context={params:Promise<{ticketId:string}>};
const statuses=["triaged","assigned","in_progress","waiting_customer","resolved","closed"];
export async function POST(request:Request,{params}:Context){
 if(!validateSameOrigin(request))return NextResponse.json({error:"invalid_origin"},{status:403});
 const access=await requireAdmin();if(access.response)return access.response;
 const {ticketId}=await params;if(!/^[0-9a-f-]{36}$/i.test(ticketId))return NextResponse.json({error:"invalid_id"},{status:422});
 let body:unknown;try{body=await readJsonBody(request);}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"invalid_payload"},{status:422});
 const input=body as Record<string,unknown>;
 if(typeof input.status!=="string"||!statuses.includes(input.status))return NextResponse.json({error:"invalid_ticket_status"},{status:422});
 if(input.note!=null&&(typeof input.note!=="string"||input.note.length>1000))return NextResponse.json({error:"invalid_ticket_note"},{status:422});
 const db=openLocalDatabase();initializeAiReceptionistSchema(db);
 try{return NextResponse.json(updateSupportTicketStatus(db,ticketId,input.status,access.session.sub,input.note==null?null:input.note),{headers:{"Cache-Control":"no-store"}});}
 catch(error){const code=error instanceof Error?error.message:"ticket_update_failed";return NextResponse.json({error:code},{status:code==="ticket_not_found"?404:code==="invalid_ticket_transition"?409:422});}
}
