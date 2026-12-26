import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {updateManagerRequestItemReview} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {createManagerMutationHandler,isUuid} from "@/lib/manager-mutation-handler.mjs";
export const runtime="nodejs";
type Context={params:Promise<{requestId:string;itemId:string}>};
const handle=createManagerMutationHandler({
 permission:"orders:update:scope",
 getSession:getCurrentIdentitySession,
 authorizeAccess,
 getParams:async context=>(context as Context).params,
 validParams:params=>isUuid(params.requestId)&&isUuid(params.itemId),
 readBody:readJsonBody,
 validateBody:body=>{
  if(!body||typeof body!=="object"||Array.isArray(body))return "invalid_review_input";
  const value=body as {status?:unknown;note?:unknown};
  if(value.status!=="accepted"&&value.status!=="rejected")return "invalid_review_status";
  if(value.note!==undefined&&value.note!==null&&(typeof value.note!=="string"||value.note.length>1000))return "invalid_manager_note";
  return null;
 },
 execute:({params,value,scopes,session})=>{
  const input=value as {status:"accepted"|"rejected";note?:string|null};
  return updateManagerRequestItemReview(params.requestId,params.itemId,input.status,input.note,scopes,session.sub);
 },
 mapError:error=>{
  const code=error instanceof Error?error.message:"review_failed";
  const status=code==="forbidden_scope"?403:code==="request_item_not_found"?404:code.startsWith("invalid_")?409:503;
  return {status,error:status===503?"review_failed":code};
 }
});
export async function POST(request:Request,context:Context){return handle(request,context);}
