import { createHash, randomUUID } from "node:crypto";
export const MAX_SOURCE_CHARS=200000;
export function normalizePersianText(value) {
 return String(value??"").normalize("NFKC").replace(/[\u064A\u0649]/g,"ی").replace(/\u0643/g,"ک").replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[\u200c\u200d]/g," ").replace(/\s+/g," ").trim();
}
export function validateKnowledgeInput(input) {
 if(!input||typeof input!=="object"||Array.isArray(input))throw new Error("invalid_knowledge_input");
 const title=String(input.title??"").trim(),content=String(input.content??"").trim(),category=String(input.category??"general").trim();
 const sourceUri=input.sourceUri==null?null:String(input.sourceUri).trim();
 if(title.length<2||title.length>180)throw new Error("invalid_knowledge_title");
 if(content.length<20||content.length>MAX_SOURCE_CHARS)throw new Error("invalid_knowledge_content");
 if(!/^[a-z][a-z0-9_-]{1,39}$/.test(category))throw new Error("invalid_knowledge_category");
 if(sourceUri&&(sourceUri.length>2048||!/^https:\/\//i.test(sourceUri)))throw new Error("invalid_knowledge_source_uri");
 return {title,content:normalizePersianText(content),category,sourceUri};
}
export function chunkKnowledgeText(content,{chunkSize=1200,overlap=160}={}) {
 const normalized=normalizePersianText(content);
 if(!normalized)return [];
 if(!Number.isInteger(chunkSize)||chunkSize<200||chunkSize>5000)throw new Error("invalid_chunk_size");
 if(!Number.isInteger(overlap)||overlap<0||overlap>=chunkSize/2)throw new Error("invalid_chunk_overlap");
 const chunks=[];let start=0;
 while(start<normalized.length){
  let end=Math.min(start+chunkSize,normalized.length);
  if(end<normalized.length){const boundary=normalized.lastIndexOf(" ",end);if(boundary>start+Math.floor(chunkSize*.6))end=boundary;}
  const text=normalized.slice(start,end).trim();if(text)chunks.push({ordinal:chunks.length,content:text,startOffset:start,endOffset:end});
  if(end>=normalized.length)break;start=Math.max(start+1,end-overlap);
 }
 return chunks;
}
export function createKnowledgeRecord(input,actorId) {
 const value=validateKnowledgeInput(input),now=new Date().toISOString();
 return {id:randomUUID(),...value,sha256:createHash("sha256").update(value.content,"utf8").digest("hex"),status:"pending_review",uploadedBy:String(actorId),createdAt:now,updatedAt:now};
}
