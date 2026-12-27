import {createHash,randomUUID} from "node:crypto";
import {chunkKnowledgeText,createKnowledgeRecord,normalizePersianText} from "./knowledge.mjs";
import {BUILTIN_KNOWLEDGE} from "./seed-knowledge.mjs";

export function initializeAiReceptionistSchema(db){
 db.exec([
 "CREATE TABLE IF NOT EXISTS ai_knowledge_sources(id TEXT PRIMARY KEY,title TEXT NOT NULL,category TEXT NOT NULL,source_uri TEXT,content TEXT NOT NULL,sha256 TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('pending_review','approved','rejected','archived')),uploaded_by TEXT NOT NULL,reviewed_by TEXT,reviewed_at TEXT,review_note TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL)",
 "CREATE INDEX IF NOT EXISTS ai_knowledge_sources_status_idx ON ai_knowledge_sources(status,category,updated_at)",
 "CREATE TABLE IF NOT EXISTS ai_knowledge_chunks(id TEXT PRIMARY KEY,source_id TEXT NOT NULL REFERENCES ai_knowledge_sources(id) ON DELETE CASCADE,ordinal INTEGER NOT NULL,content TEXT NOT NULL,start_offset INTEGER NOT NULL,end_offset INTEGER NOT NULL,UNIQUE(source_id,ordinal))",
 "CREATE INDEX IF NOT EXISTS ai_knowledge_chunks_source_idx ON ai_knowledge_chunks(source_id,ordinal)",
 "CREATE TABLE IF NOT EXISTS ai_conversations(id TEXT PRIMARY KEY,visitor_key_hash TEXT,customer_user_id TEXT,language TEXT NOT NULL DEFAULT 'fa',status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed','escalated')),intent TEXT NOT NULL DEFAULT 'general_information',consent_recorded INTEGER NOT NULL DEFAULT 0 CHECK(consent_recorded IN (0,1)),created_at TEXT NOT NULL,updated_at TEXT NOT NULL)",
 "CREATE INDEX IF NOT EXISTS ai_conversations_owner_idx ON ai_conversations(customer_user_id,updated_at)",
 "CREATE TABLE IF NOT EXISTS ai_messages(id TEXT PRIMARY KEY,conversation_id TEXT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,role TEXT NOT NULL CHECK(role IN ('visitor','assistant','system','tool')),content TEXT NOT NULL,source_ids_json TEXT NOT NULL DEFAULT '[]',created_at TEXT NOT NULL)",
 "CREATE INDEX IF NOT EXISTS ai_messages_conversation_idx ON ai_messages(conversation_id,created_at)",
 "CREATE TABLE IF NOT EXISTS ai_tickets(id TEXT PRIMARY KEY,ticket_number TEXT NOT NULL UNIQUE,conversation_id TEXT REFERENCES ai_conversations(id) ON DELETE SET NULL,customer_user_id TEXT,customer_name TEXT NOT NULL,contact TEXT NOT NULL,subject TEXT NOT NULL,description TEXT NOT NULL,category TEXT NOT NULL,priority TEXT NOT NULL CHECK(priority IN ('low','normal','high','urgent')),status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','triaged','assigned','in_progress','waiting_customer','resolved','closed')),scope_id TEXT,assigned_to TEXT,consent_recorded INTEGER NOT NULL CHECK(consent_recorded=1),created_at TEXT NOT NULL,updated_at TEXT NOT NULL)",
 "CREATE INDEX IF NOT EXISTS ai_tickets_queue_idx ON ai_tickets(status,priority,created_at)",
 "CREATE INDEX IF NOT EXISTS ai_tickets_owner_idx ON ai_tickets(customer_user_id,created_at)",
 "CREATE TABLE IF NOT EXISTS ai_ticket_events(id TEXT PRIMARY KEY,ticket_id TEXT NOT NULL REFERENCES ai_tickets(id) ON DELETE CASCADE,actor_id TEXT,event_type TEXT NOT NULL,from_status TEXT,to_status TEXT,note TEXT,created_at TEXT NOT NULL)",
 "CREATE INDEX IF NOT EXISTS ai_ticket_events_ticket_idx ON ai_ticket_events(ticket_id,created_at)",
 "CREATE TABLE IF NOT EXISTS ai_agent_feedback(id TEXT PRIMARY KEY,conversation_id TEXT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,message_id TEXT REFERENCES ai_messages(id) ON DELETE SET NULL,rating TEXT NOT NULL CHECK(rating IN ('helpful','not_helpful','incorrect')),reason TEXT,created_at TEXT NOT NULL)"
 ].join(";"));
 const hasInquiryTable=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='order_inquiries'").get();
 if(hasInquiryTable){
  const inquiryColumns=db.prepare("PRAGMA table_info(order_inquiries)").all();
  if(!inquiryColumns.some(column=>column.name==="ai_conversation_id"))db.exec("ALTER TABLE order_inquiries ADD COLUMN ai_conversation_id TEXT");
  if(!inquiryColumns.some(column=>column.name==="ai_consent_recorded"))db.exec("ALTER TABLE order_inquiries ADD COLUMN ai_consent_recorded INTEGER NOT NULL DEFAULT 0 CHECK(ai_consent_recorded IN (0,1))");
  db.exec("CREATE INDEX IF NOT EXISTS order_inquiries_ai_conversation_idx ON order_inquiries(ai_conversation_id)");
 }
 const sourceInsert=db.prepare("INSERT OR IGNORE INTO ai_knowledge_sources(id,title,category,source_uri,content,sha256,status,uploaded_by,reviewed_by,reviewed_at,created_at,updated_at) VALUES(?,?,?,?,?,?,'approved','system:repository-seed','system:repository-seed',?,?,?)");
 const chunkInsert=db.prepare("INSERT OR IGNORE INTO ai_knowledge_chunks(id,source_id,ordinal,content,start_offset,end_offset) VALUES(?,?,?,?,?,?)");
 for(const seed of BUILTIN_KNOWLEDGE){
  const content=normalizePersianText(seed.content),now=new Date().toISOString(),hash=createHash("sha256").update(content).digest("hex");
  sourceInsert.run(seed.id,seed.title,seed.category,seed.sourceUri,content,hash,now,now,now);
  for(const chunk of chunkKnowledgeText(content))chunkInsert.run(seed.id+"-"+chunk.ordinal,seed.id,chunk.ordinal,chunk.content,chunk.startOffset,chunk.endOffset);
 }
}

export function createKnowledgeSource(db,input,actorId){
 initializeAiReceptionistSchema(db);
 const record=createKnowledgeRecord(input,actorId),chunks=chunkKnowledgeText(record.content);
 db.exec("BEGIN IMMEDIATE");
 try{
  db.prepare("INSERT INTO ai_knowledge_sources(id,title,category,source_uri,content,sha256,status,uploaded_by,created_at,updated_at) VALUES(?,?,?,?,?,?,'pending_review',?,?,?)")
   .run(record.id,record.title,record.category,record.sourceUri,record.content,record.sha256,record.uploadedBy,record.createdAt,record.updatedAt);
  const insert=db.prepare("INSERT INTO ai_knowledge_chunks(id,source_id,ordinal,content,start_offset,end_offset) VALUES(?,?,?,?,?,?)");
  for(const chunk of chunks)insert.run(randomUUID(),record.id,chunk.ordinal,chunk.content,chunk.startOffset,chunk.endOffset);
  db.exec("COMMIT");
  return {id:record.id,title:record.title,category:record.category,sha256:record.sha256,status:record.status,chunkCount:chunks.length,createdAt:record.createdAt};
 }catch(error){db.exec("ROLLBACK");throw error;}
}

export function reviewKnowledgeSource(db,id,decision,actorId,note=null){
 initializeAiReceptionistSchema(db);
 if(!["approved","rejected","archived"].includes(decision))throw new Error("invalid_knowledge_decision");
 const now=new Date().toISOString();
 const result=db.prepare("UPDATE ai_knowledge_sources SET status=?,reviewed_by=?,reviewed_at=?,review_note=?,updated_at=? WHERE id=? AND status IN ('pending_review','approved')")
  .run(decision,String(actorId),now,note==null?null:String(note).slice(0,1000),now,id);
 if(result.changes!==1)throw new Error("knowledge_source_not_found_or_not_reviewable");
 return db.prepare("SELECT id,title,category,status,sha256,reviewed_by,reviewed_at,review_note FROM ai_knowledge_sources WHERE id=?").get(id);
}

export function listKnowledgeSources(db,{status=null,limit=50}={}){
 initializeAiReceptionistSchema(db);
 const max=Math.max(1,Math.min(Number.isInteger(limit)?limit:50,100));
 if(status)return db.prepare("SELECT id,title,category,source_uri,status,sha256,uploaded_by,reviewed_by,created_at,updated_at FROM ai_knowledge_sources WHERE status=? ORDER BY updated_at DESC LIMIT ?").all(status,max);
 return db.prepare("SELECT id,title,category,source_uri,status,sha256,uploaded_by,reviewed_by,created_at,updated_at FROM ai_knowledge_sources ORDER BY updated_at DESC LIMIT ?").all(max);
}

export function searchApprovedKnowledge(db,query,limit=5){
 initializeAiReceptionistSchema(db);
 const tokens=normalizePersianText(query).slice(0,1000).split(/\\s+/).filter(x=>x.length>=2&&/^[\\p{L}\\p{N}-]+$/u.test(x)).slice(0,12);
 if(!tokens.length)return [];
 const conditions=tokens.map(()=>"(c.content LIKE ? OR s.title LIKE ?)").join(" OR ");
 const args=tokens.flatMap(x=>["%"+x+"%","%"+x+"%"]);
 const max=Math.max(1,Math.min(Number.isInteger(limit)?limit:5,10));
 return db.prepare("SELECT s.id AS source_id,s.title,s.category,c.id AS chunk_id,c.content,0 AS score FROM ai_knowledge_chunks c JOIN ai_knowledge_sources s ON s.id=c.source_id WHERE s.status='approved' AND ("+conditions+") ORDER BY s.updated_at DESC,c.ordinal ASC LIMIT ?").all(...args,max);
}

export function createConversation(db,{visitorKeyHash=null,customerUserId=null,language="fa",consent=false}={}){
 initializeAiReceptionistSchema(db);if(!consent)throw new Error("conversation_consent_required");
 const id=randomUUID(),now=new Date().toISOString();
 db.prepare("INSERT INTO ai_conversations(id,visitor_key_hash,customer_user_id,language,consent_recorded,created_at,updated_at) VALUES(?,?,?,?,1,?,?)").run(id,visitorKeyHash,customerUserId,language==="en"?"en":"fa",now,now);
 return {id,createdAt:now};
}
export function getConversation(db,id,visitorKeyHash){
 initializeAiReceptionistSchema(db);
 return db.prepare("SELECT id,customer_user_id,language,status,intent,consent_recorded,created_at,updated_at FROM ai_conversations WHERE id=? AND visitor_key_hash=?").get(id,visitorKeyHash)??null;
}
export function appendConversationMessage(db,{conversationId,role,content,sourceIds=[]}){
 initializeAiReceptionistSchema(db);
 if(!["visitor","assistant","system","tool"].includes(role))throw new Error("invalid_message_role");
 const text=String(content??"").trim();if(!text||text.length>12000)throw new Error("invalid_message_content");
 const id=randomUUID(),now=new Date().toISOString();
 db.prepare("INSERT INTO ai_messages(id,conversation_id,role,content,source_ids_json,created_at) VALUES(?,?,?,?,?,?)").run(id,conversationId,role,text,JSON.stringify(sourceIds.slice(0,10)),now);
 db.prepare("UPDATE ai_conversations SET updated_at=? WHERE id=?").run(now,conversationId);
 return {id,createdAt:now};
}
export function listConversationMessages(db,id,limit=8){
 initializeAiReceptionistSchema(db);const max=Math.max(1,Math.min(Number.isInteger(limit)?limit:8,20));
 return db.prepare("SELECT role,content,created_at FROM ai_messages WHERE conversation_id=? ORDER BY created_at DESC LIMIT ?").all(id,max).reverse();
}
export function updateConversationIntent(db,id,intent){
 initializeAiReceptionistSchema(db);db.prepare("UPDATE ai_conversations SET intent=?,updated_at=? WHERE id=?").run(String(intent).slice(0,60),new Date().toISOString(),id);
}

export function createSupportTicket(db,input){
 initializeAiReceptionistSchema(db);
 const value={customerName:String(input.customerName??"").trim(),contact:String(input.contact??"").trim(),subject:String(input.subject??"").trim(),description:String(input.description??"").trim(),category:String(input.category??"general").trim(),priority:["low","normal","high","urgent"].includes(input.priority)?input.priority:"normal"};
 if(input.consent!==true)throw new Error("ticket_consent_required");
 if(value.customerName.length<2||value.customerName.length>120)throw new Error("invalid_ticket_customer_name");
 if(value.contact.length<5||value.contact.length>180)throw new Error("invalid_ticket_contact");
 if(value.subject.length<3||value.subject.length>180)throw new Error("invalid_ticket_subject");
 if(value.description.length<10||value.description.length>5000)throw new Error("invalid_ticket_description");
 if(!/^[a-z][a-z0-9_-]{1,39}$/.test(value.category))throw new Error("invalid_ticket_category");
 const id=randomUUID(),now=new Date().toISOString(),number="NMS-"+now.slice(0,10).replaceAll("-","")+"-"+id.slice(0,6).toUpperCase();
 db.exec("BEGIN IMMEDIATE");
 try{
  db.prepare("INSERT INTO ai_tickets(id,ticket_number,conversation_id,customer_user_id,customer_name,contact,subject,description,category,priority,scope_id,consent_recorded,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,1,?,?)")
   .run(id,number,input.conversationId??null,input.customerUserId??null,value.customerName,value.contact,value.subject,value.description,value.category,value.priority,input.scopeId??null,now,now);
  db.prepare("INSERT INTO ai_ticket_events(id,ticket_id,actor_id,event_type,to_status,note,created_at) VALUES(?,?,?,'ticket.created','new','Ticket submitted by visitor with explicit consent',?)").run(randomUUID(),id,input.customerUserId??null,now);
  db.exec("COMMIT");return {id,ticketNumber:number,status:"new",createdAt:now};
 }catch(error){db.exec("ROLLBACK");throw error;}
}
export function listSupportTickets(db,{status=null,scopeIds=null,limit=50}={}){
 initializeAiReceptionistSchema(db);const max=Math.max(1,Math.min(Number.isInteger(limit)?limit:50,100));
 const columns="id,ticket_number,conversation_id,customer_user_id,customer_name,contact,subject,description,category,priority,status,scope_id,assigned_to,created_at,updated_at";
 if(Array.isArray(scopeIds)){
  if(!scopeIds.length)return [];
  const marks=scopeIds.map(()=>" ?").join(",").replaceAll(" ","");
  const args=status?[...scopeIds,status,max]:[...scopeIds,max];
  return db.prepare("SELECT "+columns+" FROM ai_tickets WHERE scope_id IN ("+marks+") "+(status?"AND status=? ":"")+"ORDER BY created_at DESC LIMIT ?").all(...args);
 }
 if(status)return db.prepare("SELECT "+columns+" FROM ai_tickets WHERE status=? ORDER BY created_at DESC LIMIT ?").all(status,max);
 return db.prepare("SELECT "+columns+" FROM ai_tickets ORDER BY created_at DESC LIMIT ?").all(max);
}
const TICKET_TRANSITIONS={new:["triaged","assigned","closed"],triaged:["assigned","in_progress","waiting_customer","resolved","closed"],assigned:["in_progress","waiting_customer","resolved","closed"],in_progress:["waiting_customer","resolved","closed"],waiting_customer:["in_progress","resolved","closed"],resolved:["closed"],closed:[]};
export function updateSupportTicketStatus(db,id,nextStatus,actorId,note=null){
 initializeAiReceptionistSchema(db);
 if(!Object.hasOwn(TICKET_TRANSITIONS,nextStatus))throw new Error("invalid_ticket_status");
 if(typeof actorId!=="string"||!actorId.trim())throw new Error("ticket_actor_required");
 if(note!=null&&(typeof note!=="string"||note.length>1000))throw new Error("invalid_ticket_note");
 db.exec("BEGIN IMMEDIATE");
 try{
  const current=db.prepare("SELECT status FROM ai_tickets WHERE id=?").get(id);
  if(!current)throw new Error("ticket_not_found");
  if(!TICKET_TRANSITIONS[current.status]?.includes(nextStatus))throw new Error("invalid_ticket_transition");
  const now=new Date().toISOString();
  db.prepare("UPDATE ai_tickets SET status=?,updated_at=? WHERE id=?").run(nextStatus,now,id);
  db.prepare("INSERT INTO ai_ticket_events(id,ticket_id,actor_id,event_type,from_status,to_status,note,created_at) VALUES(?,?,?,'ticket.status_changed',?,?,?,?)").run(randomUUID(),id,actorId,current.status,nextStatus,note,now);
  db.exec("COMMIT");return {id,status:nextStatus,updatedAt:now};
 }catch(error){db.exec("ROLLBACK");throw error;}
}

export function listRecentConversations(db,limit=50){
 initializeAiReceptionistSchema(db);const max=Math.max(1,Math.min(Number.isInteger(limit)?limit:50,100));
 return db.prepare("SELECT c.id,c.language,c.status,c.intent,c.created_at,c.updated_at,(SELECT substr(m.content,1,300) FROM ai_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,(SELECT COUNT(*) FROM order_inquiries i WHERE i.ai_conversation_id=c.id) AS enquiry_count,(SELECT COUNT(*) FROM ai_tickets t WHERE t.conversation_id=c.id) AS ticket_count FROM ai_conversations c ORDER BY c.updated_at DESC LIMIT ?").all(max);
}
