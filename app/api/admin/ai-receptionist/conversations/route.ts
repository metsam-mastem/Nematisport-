import {NextResponse} from "next/server";
import {openLocalDatabase} from "@/lib/local-db.mjs";
import {initializeAiReceptionistSchema,listRecentConversations} from "@/lib/ai-receptionist/store.mjs";
import {requireAdmin} from "@/lib/ai-receptionist/http.mjs";
export const runtime="nodejs";
export async function GET(){
 const access=await requireAdmin();if(access.response)return access.response;
 const db=openLocalDatabase();initializeAiReceptionistSchema(db);
 return NextResponse.json({conversations:listRecentConversations(db,50)},{headers:{"Cache-Control":"no-store"}});
}
