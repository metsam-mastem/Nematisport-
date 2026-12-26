import { bootstrapFirstAdmin } from "../lib/identity-store.mjs";

const issuer=process.env.NEMATI_ADMIN_BOOTSTRAP_ISSUER;
const subject=process.env.NEMATI_ADMIN_BOOTSTRAP_SUBJECT;
const confirmation=process.env.NEMATI_ADMIN_BOOTSTRAP_CONFIRM;
const confirmed=process.argv.includes("--confirm");

if(!issuer||!subject){
  console.error("Set NEMATI_ADMIN_BOOTSTRAP_ISSUER and NEMATI_ADMIN_BOOTSTRAP_SUBJECT to the exact provider identity.");
  process.exitCode=2;
} else if(!confirmed||confirmation!=="NEMATI_BOOTSTRAP_FIRST_ADMIN"){
  console.log(JSON.stringify({dryRun:true,issuer,subject,action:"grant the first global administrator role",requiredFlag:"--confirm",requiredConfirmation:"NEMATI_BOOTSTRAP_FIRST_ADMIN"}));
  process.exitCode=2;
} else {
  try {
    const result=bootstrapFirstAdmin({issuer,subject,confirmation});
    console.log(JSON.stringify({bootstrapped:true,userId:result.userId,roleBindingId:result.roleBindingId}));
  } catch(error) {
    console.error(error instanceof Error?error.message:"admin_bootstrap_failed");
    process.exitCode=1;
  }
}
