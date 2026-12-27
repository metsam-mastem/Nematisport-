import {NextResponse} from "next/server";
import {openLocalDatabase} from "@/lib/local-db.mjs";
import {initializeAiReceptionistSchema,listSupportTickets} from "@/lib/ai-receptionist/store.mjs";
import {requireAdmin} from "@/lib/ai-receptionist/http.mjs";
export const runtime="nodejs";
export async function GET(request:Request){
 const access=await requireAdmin();if(access.response)return access.response;
 const db=openLocalDatabase();initializeAiReceptionistSchema(db);
 return NextResponse.json({tickets:listSupportTickets(db,{status:new URL(request.url).searchParams.get("status"),limit:100})},{headers:{"Cache-Control":"no-store"}});
}
