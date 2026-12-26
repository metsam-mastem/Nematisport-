import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {updateManagerProductionStatus} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {createManagerMutationHandler} from "@/lib/manager-api.mjs";
export const runtime="nodejs";
type Context={params:Promise<{orderId:string;itemId:string}>};
type MutationInput={orderId:string;itemId:string;status:"queued"|"in_production"|"quality_check"|"ready"|"dispatched";note:string|null;scopes:string[];actorId:string};
const handle=createManagerMutationHandler({
 permission:"production:update:scope",
 idParams:["orderId","itemId"],
 statuses:["queued","in_production","quality_check","ready","dispatched"],
 invalidBodyError:"invalid_production_input",
 invalidStatusError:"invalid_production_status",
 fallbackError:"production_update_failed",
 errorStatuses:{forbidden_scope:403,order_item_not_found:404,order_not_paid:409,invalid_production_transition:409},
},{
 getSession:getCurrentIdentitySession,
 authorizeAccess,
 readJsonBody,
 mutate:(input:MutationInput)=>updateManagerProductionStatus(input.orderId,input.itemId,input.status,input.note,input.scopes,input.actorId),
});
export async function POST(request:Request,{params}:Context){
 return handle(request,{params});
}
