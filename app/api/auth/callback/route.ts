import * as oidc from "openid-client";
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/identity-access.mjs";
import { consumeLoginTransaction, createIdentitySession, findOrCreateExternalIdentity } from "@/lib/identity-store.mjs";
import { getOidcConfiguration, getOidcRedirectUri, safeReturnPath } from "@/lib/oidc-client";

export const runtime = "nodejs";
const STATE_COOKIE = "nemati_oidc_state";

function sameSecret(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
}

function clearStateCookie(response: NextResponse) {
  response.cookies.set(STATE_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/callback",
    maxAge: 0,
  });
}

function loginFailure(request: Request, reason = "authentication_failed") {
  const response = NextResponse.redirect(new URL("/login?error=" + reason, request.url));
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  clearStateCookie(response);
  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state") ?? "";
  const jar = await cookies();
  const cookieState = jar.get(STATE_COOKIE)?.value ?? "";
  if (!sameSecret(state, cookieState)) return loginFailure(request, "invalid_state");

  const transaction = consumeLoginTransaction(state);
  if (!transaction) return loginFailure(request, "expired_state");
  if (url.searchParams.has("error")) return loginFailure(request, "provider_denied");

  try {
    const redirectUri = getOidcRedirectUri();
    if (new URL(redirectUri).origin !== url.origin) return loginFailure(request, "invalid_callback_origin");

    const config = await getOidcConfiguration();
    const tokens = await oidc.authorizationCodeGrant(config, url, {
      pkceCodeVerifier: transaction.codeVerifier,
      expectedState: state,
      expectedNonce: transaction.nonce,
      idTokenExpected: true,
    });
    const claims = tokens.claims();
    if (!claims || typeof claims.sub !== "string" || !claims.sub || claims.iss !== config.serverMetadata().issuer) {
      return loginFailure(request);
    }

    const identity = findOrCreateExternalIdentity({
      issuer: claims.iss,
      subject: claims.sub,
      email: typeof claims.email === "string" ? claims.email : undefined,
      emailVerified: claims.email_verified === true,
      displayName: typeof claims.name === "string" ? claims.name : undefined,
    });
    const issued = createIdentitySession(identity.userId, { ttlSeconds: 3600 });
    const response = NextResponse.redirect(new URL(safeReturnPath(transaction.redirectTo), url.origin));
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.cookies.set(SESSION_COOKIE, issued.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 3600,
    });
    clearStateCookie(response);
    return response;
  } catch {
    return loginFailure(request);
  }
}
