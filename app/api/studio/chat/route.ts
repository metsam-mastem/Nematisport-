import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { buildStudioPrompt, normalizeStudioRequest } from "@/lib/studio-context.mjs";
import { verifyStudioAccessCode } from "@/lib/studio-access.mjs";
export const runtime="nodejs";
export const maxDuration=90;
const DEFAULT_BASE_URL="http://127.0.0.1:8081/v1";
const windows=new Map<string,{count:number;resetAt:number}>();
function getBaseUrl(){
 const value=process.env.LOCAL_LLM_BASE_URL||DEFAULT_BASE_URL, parsed=new URL(value);
 if(!["127.0.0.1","localhost","[::1]","::1"].includes(parsed.hostname))throw new Error("local_model_must_bind_to_loopback");
 return value.replace(/\/$/,"");
}
function isLimited(request:Request){
 const ip=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"local-device";
 const key=createHash("sha256").update(ip).digest("hex"),now=Date.now(),current=windows.get(key);
 if(!current||current.resetAt<=now){windows.set(key,{count:1,resetAt:now+60000});return false;}
 current.count+=1;return current.count>12;
}
export async function GET(){
 const model=process.env.LOCAL_LLM_MODEL||"Qwen3-0.6B-Q4_K_M";
 try{
  const base=getBaseUrl().replace(/\/v1$/,"");
  const response=await fetch(`${base}/health`,{cache:"no-store",signal:AbortSignal.timeout(1500)});
  return NextResponse.json({provider:"llama.cpp",configured:response.ok,accessRequired:Boolean(process.env.STUDIO_ACCESS_CODE),model,mode:"local"},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({provider:"llama.cpp",configured:false,accessRequired:Boolean(process.env.STUDIO_ACCESS_CODE),model,mode:"local",error:"local_model_unavailable"},{headers:{"Cache-Control":"no-store"}});}
}
export async function POST(request:Request){
 if(isLimited(request))return NextResponse.json({error:"rate_limit_exceeded"},{status:429});
 let payload:unknown;
 try{const raw=await request.text();if(new TextEncoder().encode(raw).byteLength>20000)return NextResponse.json({error:"request_too_large"},{status:413});payload=JSON.parse(raw);}
 catch{return NextResponse.json({error:"invalid_json"},{status:400});}
 const normalized=normalizeStudioRequest(payload);
 if(!normalized.ok||!normalized.value)return NextResponse.json({error:"error" in normalized?normalized.error:"invalid_request"},{status:422});
 const code=process.env.STUDIO_ACCESS_CODE;
 if(code&&!verifyStudioAccessCode(code,request.headers.get("x-studio-access-code")||""))return NextResponse.json({error:"studio_access_denied"},{status:401});
 try{
  const base=getBaseUrl(),prompt=buildStudioPrompt(normalized.value);
  const history=Array.isArray((payload as {history?:unknown})?.history)?((payload as {history:unknown[]}).history).slice(-8).flatMap(entry=>{
   if(!entry||typeof entry!=="object")return [];
   const item=entry as {role?:unknown;text?:unknown};
   if(!["user","model","assistant"].includes(String(item.role))||typeof item.text!=="string")return [];
   return [{role:item.role==="user"?"user":"assistant",content:item.text.slice(0,6000)}];
  }):[];
  const response=await fetch(`${base}/chat/completions`,{
   method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({model:process.env.LOCAL_LLM_MODEL||"local-model",messages:[{role:"system",content:prompt},...history,{role:"user",content:normalized.value.message}],temperature:0.55,max_tokens:1200,stream:false}),
   cache:"no-store",signal:AbortSignal.timeout(80000)
  });
  if(!response.ok)return NextResponse.json({error:"local_model_request_failed"},{status:502});
  const result=await response.json(),text=result?.choices?.[0]?.message?.content;
  if(typeof text!=="string"||!text.trim())return NextResponse.json({error:"empty_model_response"},{status:502});
  return NextResponse.json({text:text.trim(),model:process.env.LOCAL_LLM_MODEL||"Qwen3-0.6B-Q4_K_M",provider:"llama.cpp",role:normalized.value.role,format:normalized.value.format,toolsUsed:0});
 }catch(error){const message=error instanceof Error?error.message:"";return NextResponse.json({error:message==="local_model_must_bind_to_loopback"?message:"local_model_unavailable"},{status:503});}
}
