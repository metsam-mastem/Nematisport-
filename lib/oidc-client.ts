import * as oidc from "openid-client";

let configurationPromise: Promise<oidc.Configuration> | undefined;

export function getOidcRedirectUri() {
  const value = process.env.NEMATI_OIDC_REDIRECT_URI;
  if (!value) throw new Error("oidc_not_configured");
  const url = new URL(value);
  if (url.pathname !== "/api/auth/callback" || url.search || url.hash) {
    throw new Error("oidc_redirect_uri_invalid");
  }
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("oidc_https_required");
  }
  return url.href;
}

export async function getOidcConfiguration() {
  const issuerValue = process.env.NEMATI_OIDC_ISSUER;
  const clientId = process.env.NEMATI_OIDC_CLIENT_ID;
  if (!issuerValue || !clientId) throw new Error("oidc_not_configured");
  const issuer = new URL(issuerValue);
  if (issuer.protocol !== "https:" &&
      !(process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(issuer.hostname))) {
    throw new Error("oidc_issuer_https_required");
  }
  if (!configurationPromise) {
    configurationPromise = oidc.discovery(
      issuer,
      clientId,
      process.env.NEMATI_OIDC_CLIENT_SECRET || undefined,
    ).catch((error) => {
      configurationPromise = undefined;
      throw error;
    });
  }
  return configurationPromise;
}
