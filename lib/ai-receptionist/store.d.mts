import type { DatabaseSync } from "node:sqlite";
export interface KnowledgeHit { source_id:string; title:string; category:string; chunk_id:string; content:string; score:number }
export interface ConversationSummary { id:string; language:string; status:string; intent:string; created_at:string; updated_at:string; last_message:string|null; enquiry_count:number; ticket_count:number }
export function initializeAiReceptionistSchema(db:DatabaseSync):void;
export function createKnowledgeSource(db:DatabaseSync,input:{title?:unknown;category?:unknown;content?:unknown;sourceUri?:unknown},actorId:string):{id:string;title:string;category:string;sha256:string;status:string;chunkCount:number;createdAt:string};
export function reviewKnowledgeSource(db:DatabaseSync,id:string,decision:string,actorId:string,note?:string|null):Record<string,unknown>;
export function listKnowledgeSources(db:DatabaseSync,options?:{status?:string|null;limit?:number}):Array<Record<string,unknown>>;
export function searchApprovedKnowledge(db:DatabaseSync,query:string,limit?:number):KnowledgeHit[];
export function createConversation(db:DatabaseSync,input?:{visitorKeyHash?:string|null;customerUserId?:string|null;language?:"fa"|"en";consent?:boolean}):{id:string;createdAt:string};
export function getConversation(db:DatabaseSync,id:string,visitorKeyHash:string):({id:string;customer_user_id:string|null;language:string;status:string;intent:string;consent_recorded:number;created_at:string;updated_at:string})|null;
export function appendConversationMessage(db:DatabaseSync,input:{conversationId:string;role:"visitor"|"assistant"|"system"|"tool";content:string;sourceIds?:string[]}):{id:string;createdAt:string};
export function listConversationMessages(db:DatabaseSync,id:string,limit?:number):Array<{role:string;content:string;created_at:string}>;
export function updateConversationIntent(db:DatabaseSync,id:string,intent:string):void;
export function createSupportTicket(db:DatabaseSync,input:{customerName?:unknown;contact?:unknown;subject?:unknown;description?:unknown;category?:unknown;priority?:unknown;consent?:boolean;conversationId?:string|null;customerUserId?:string|null;scopeId?:string|null}):{id:string;ticketNumber:string;status:string;createdAt:string};
export function listSupportTickets(db:DatabaseSync,options?:{status?:string|null;scopeIds?:string[]|null;limit?:number}):Array<Record<string,unknown>>;
export function updateSupportTicketStatus(db:DatabaseSync,id:string,nextStatus:string,actorId:string,note?:string|null):{id:string;status:string;updatedAt:string};
export function listRecentConversations(db:DatabaseSync,limit?:number):ConversationSummary[];
