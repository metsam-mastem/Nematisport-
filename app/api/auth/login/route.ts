import * as oidc from "openid-client";
import {NextResponse} from "next/server";
import {createLoginTransaction} from "@/lib/identity-store.mjs";
import {getOidcConfiguration,getOidcRedirectUri} from "@/lib/oidc-client";

export const runtime="nodejs";
const STATE_COOKIE="nemati_oidc_state";
function safeReturnPath(value:string|null) {
  if(!value||!value.startsWith("/")||value.startsWith("//")||value.includes("\\\\")||value.length>500)return "/account";
  try {
    const parsed=new URL(value,"https://nemati.invalid");
    if(parsed.origin!=="https://nemati.invalid")return "/account";
    return parsed.pathname+parsed.search+parsed.hash;
  } catch { return "/account"; }
}
export async function GET(request:Request) {
  try {
    const config=await getOidcConfiguration(),redirectUri=getOidcRedirectUri();
    const state=oidc.randomState(),nonce=oidc.randomNonce(),codeVerifier=oidc.randomPKCECodeVerifier();
    const codeChallenge=await oidc.calculatePKCECodeChallenge(codeVerifier);
    const redirectTo=safeReturnPath(new URL(request.url).searchParams.get("next"));
    createLoginTransaction({state,nonce,codeVerifier,redirectTo});
    const authorizationUrl=oidc.buildAuthorizationUrl(config,{
      redirect_uri:redirectUri,scope:"openid email profile",response_type:"code",
      state,nonce,code_challenge:codeChallenge,code_challenge_method:"S256",
    });
    const response=NextResponse.redirect(authorizationUrl);
    response.cookies.set(STATE_COOKIE,state,{
      httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",
      path:"/api/auth/callback",maxAge:600,
    });
    return response;
  } catch {
    return NextResponse.redirect(new URL("/login?error=provider_unavailable",request.url));
  }
}
