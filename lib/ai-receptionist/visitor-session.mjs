import {createHash,createHmac,randomBytes,timingSafeEqual} from "node:crypto";
export const VISITOR_COOKIE="nms_ai_visitor",VISITOR_TTL_SECONDS=7776000;
function sign(value,secret){return createHmac("sha256",secret).update(value).digest("base64url");}
export function issueVisitorToken(secret,now=Date.now()){
 if(typeof secret!=="string"||secret.length<32)throw new Error("ai_visitor_secret_not_configured");
 const payload=String(Math.floor(now/1000)+VISITOR_TTL_SECONDS)+"."+randomBytes(32).toString("base64url");
 return payload+"."+sign(payload,secret);
}
export function verifyVisitorToken(token,secret,now=Date.now()){
 if(typeof token!=="string"||token.length>256||typeof secret!=="string"||secret.length<32)return null;
 const [expiry,nonce,signature,extra]=token.split(".");
 if(!expiry||!nonce||!signature||extra!==undefined||!/^\d+$/.test(expiry))return null;
 const exp=Number(expiry),nowSeconds=Math.floor(now/1000);
 if(!Number.isSafeInteger(exp)||exp<=nowSeconds||exp>nowSeconds+VISITOR_TTL_SECONDS+60)return null;
 const expected=sign(expiry+"."+nonce,secret),a=Buffer.from(signature),b=Buffer.from(expected);
 if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 return createHash("sha256").update(token).digest("hex");
}
