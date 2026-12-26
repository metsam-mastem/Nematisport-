import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {updateManagerRequestItemReview} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {createManagerMutationHandler} from "@/lib/manager-api.mjs";
export const runtime="nodejs";
type Context={params:Promise<{requestId:string;itemId:string}>};
type MutationInput={requestId:string;itemId:string;status:"accepted"|"rejected";note:string|null;scopes:string[];actorId:string};
const handle=createManagerMutationHandler({
 permission:"orders:update:scope",
 idParams:["requestId","itemId"],
 statuses:["accepted","rejected"],
 invalidBodyError:"invalid_review_input",
 invalidStatusError:"invalid_review_status",
 fallbackError:"review_failed",
 errorStatuses:{forbidden_scope:403,request_item_not_found:404,invalid_review_transition:409},
},{
 getSession:getCurrentIdentitySession,
 authorizeAccess,
 readJsonBody,
 mutate:(input:MutationInput)=>updateManagerRequestItemReview(input.requestId,input.itemId,input.status,input.note,input.scopes,input.actorId),
});
export async function POST(request:Request,{params}:Context){
 return handle(request,{params});
}
