import {NextResponse} from "next/server";
import {openLocalDatabase} from "@/lib/local-db.mjs";
import {initializeAiReceptionistSchema} from "@/lib/ai-receptionist/store.mjs";
import {requireAdmin} from "@/lib/ai-receptionist/http.mjs";
export const runtime="nodejs";
export async function GET(){
 const access=await requireAdmin();if(access.response)return access.response;
 const db=openLocalDatabase();initializeAiReceptionistSchema(db);
 const count=(sql:string)=>Number(db.prepare(sql).get()?.count??0);
 return NextResponse.json({
 conversations:count("SELECT COUNT(*) AS count FROM ai_conversations"),
 messages:count("SELECT COUNT(*) AS count FROM ai_messages"),
 tickets:count("SELECT COUNT(*) AS count FROM ai_tickets"),
 enquiries:count("SELECT COUNT(*) AS count FROM order_inquiries"),
 openTickets:count("SELECT COUNT(*) AS count FROM ai_tickets WHERE status NOT IN ('resolved','closed')"),
 knowledgeSources:count("SELECT COUNT(*) AS count FROM ai_knowledge_sources"),
 approvedKnowledgeSources:count("SELECT COUNT(*) AS count FROM ai_knowledge_sources WHERE status='approved'"),
 ticketStatus:db.prepare("SELECT status,COUNT(*) AS count FROM ai_tickets GROUP BY status ORDER BY status").all(),
 knowledgeStatus:db.prepare("SELECT status,COUNT(*) AS count FROM ai_knowledge_sources GROUP BY status ORDER BY status").all(),
 generatedAt:new Date().toISOString()
 },{headers:{"Cache-Control":"no-store"}});
}
