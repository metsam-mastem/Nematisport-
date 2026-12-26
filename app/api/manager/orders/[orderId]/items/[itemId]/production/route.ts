import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {updateManagerProductionStatus} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {createManagerMutationHandler,isUuid} from "@/lib/manager-mutation-handler.mjs";
export const runtime="nodejs";
type Context={params:Promise<{orderId:string;itemId:string}>};
const STATUSES=new Set(["queued","in_production","quality_check","ready","dispatched"]);
const handle=createManagerMutationHandler({
 permission:"production:update:scope",
 getSession:getCurrentIdentitySession,
 authorizeAccess,
 getParams:async context=>(context as Context).params,
 validParams:params=>isUuid(params.orderId)&&isUuid(params.itemId),
 readBody:readJsonBody,
 validateBody:body=>{
  if(!body||typeof body!=="object"||Array.isArray(body))return "invalid_production_input";
  const value=body as {status?:unknown;note?:unknown};
  if(typeof value.status!=="string"||!STATUSES.has(value.status))return "invalid_production_status";
  if(value.note!==undefined&&value.note!==null&&(typeof value.note!=="string"||value.note.length>1000))return "invalid_manager_note";
  return null;
 },
 execute:({params,value,scopes,session})=>{
  const input=value as {status:"queued"|"in_production"|"quality_check"|"ready"|"dispatched";note?:string|null};
  return updateManagerProductionStatus(params.orderId,params.itemId,input.status,input.note,scopes,session.sub);
 },
 mapError:error=>{
  const code=error instanceof Error?error.message:"production_update_failed";
  const status=code==="forbidden_scope"?403:code==="order_item_not_found"?404:code==="order_not_paid"||code==="invalid_production_transition"?409:503;
  return {status,error:status===503?"production_update_failed":code};
 }
});
export async function POST(request:Request,context:Context){return handle(request,context);}
