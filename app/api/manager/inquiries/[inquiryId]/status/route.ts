import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {updateManagerInquiryStatus} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {createManagerMutationHandler,isUuid} from "@/lib/manager-mutation-handler.mjs";
export const runtime="nodejs";
type Context={params:Promise<{inquiryId:string}>};
const STATUSES=new Set(["in_review","quoted","accepted","rejected","completed"]);
const handle=createManagerMutationHandler({
 permission:"inquiries:update:scope",
 getSession:getCurrentIdentitySession,
 authorizeAccess,
 getParams:async context=>(context as Context).params,
 validParams:params=>isUuid(params.inquiryId),
 readBody:readJsonBody,
 validateBody:body=>{
  if(!body||typeof body!=="object"||Array.isArray(body))return "invalid_status_input";
  const value=body as {status?:unknown;note?:unknown};
  if(typeof value.status!=="string"||!STATUSES.has(value.status))return "invalid_inquiry_status";
  if(value.note!==undefined&&value.note!==null&&(typeof value.note!=="string"||value.note.length>1000))return "invalid_manager_note";
  return null;
 },
 execute:({params,value,scopes,session})=>{
  const input=value as {status:"in_review"|"quoted"|"accepted"|"rejected"|"completed";note?:string|null};
  return updateManagerInquiryStatus(params.inquiryId,input.status,input.note,scopes,session.sub);
 },
 mapError:error=>{
  const code=error instanceof Error?error.message:"inquiry_update_failed";
  const status=code==="forbidden_scope"?403:code==="inquiry_not_found"?404:code==="invalid_inquiry_transition"?409:503;
  return {status,error:status===503?"inquiry_update_failed":code};
 }
});
export async function POST(request:Request,context:Context){return handle(request,context);}
