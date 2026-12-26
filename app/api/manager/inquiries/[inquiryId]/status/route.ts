import {getCurrentIdentitySession} from "@/lib/identity-server";
import {authorizeAccess} from "@/lib/identity-access.mjs";
import {updateManagerInquiryStatus} from "@/lib/local-db.mjs";
import {readJsonBody} from "@/lib/read-json-body.mjs";
import {createManagerMutationHandler} from "@/lib/manager-api.mjs";
export const runtime="nodejs";
type Context={params:Promise<{inquiryId:string}>};
type MutationInput={inquiryId:string;status:"in_review"|"quoted"|"accepted"|"rejected"|"completed";note:string|null;scopes:string[];actorId:string};
const handle=createManagerMutationHandler({
 permission:"inquiries:update:scope",
 idParams:["inquiryId"],
 statuses:["in_review","quoted","accepted","rejected","completed"],
 invalidBodyError:"invalid_status_input",
 invalidStatusError:"invalid_inquiry_status",
 fallbackError:"inquiry_update_failed",
 errorStatuses:{forbidden_scope:403,inquiry_not_found:404,invalid_inquiry_transition:409},
},{
 getSession:getCurrentIdentitySession,
 authorizeAccess,
 readJsonBody,
 mutate:(input:MutationInput)=>updateManagerInquiryStatus(input.inquiryId,input.status,input.note,input.scopes,input.actorId),
});
export async function POST(request:Request,{params}:Context){
 return handle(request,{params});
}
