import * as oidc from "openid-client";
import { NextResponse } from "next/server";
import { createLoginTransaction } from "@/lib/identity-store.mjs";
import { getOidcConfiguration, getOidcRedirectUri, safeReturnPath } from "@/lib/oidc-client";

export const runtime = "nodejs";
const STATE_COOKIE = "nemati_oidc_state";

export async function GET(request: Request) {
  try {
    const requestUrl = new URL(request.url);
    const redirectUri = getOidcRedirectUri();
    if (new URL(redirectUri).origin !== requestUrl.origin) {
      throw new Error("oidc_callback_origin_mismatch");
    }

    const config = await getOidcConfiguration();
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const codeVerifier = oidc.randomPKCECodeVerifier();
    const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);
    const redirectTo = safeReturnPath(requestUrl.searchParams.get("next"));

    createLoginTransaction({ state, nonce, codeVerifier, redirectTo });
    const authorizationUrl = oidc.buildAuthorizationUrl(config, {
      redirect_uri: redirectUri,
      scope: "openid email profile",
      response_type: "code",
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
    });

    const response = NextResponse.redirect(authorizationUrl);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.cookies.set(STATE_COOKIE, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth/callback",
      maxAge: 600,
    });
    return response;
  } catch {
    const response = NextResponse.redirect(new URL("/login?error=provider_unavailable", request.url));
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }
}
