import * as oidc from "openid-client";

let configurationPromise: Promise<oidc.Configuration> | undefined;

export { safeReturnPath } from "./oidc-security.mjs";
import { safeReturnPath } from "./oidc-security.mjs";

export function getOidcRedirectUri(): string {
  const value = process.env.NEMATI_OIDC_REDIRECT_URI;
  if (!value) throw new Error("oidc_not_configured");
  let url: URL;
  try { url = new URL(value); } catch { throw new Error("oidc_redirect_uri_invalid"); }
  if (
    url.username || url.password ||
    url.pathname !== "/api/auth/callback" ||
    url.search || url.hash ||
    (process.env.NODE_ENV === "production" && url.protocol !== "https:")
  ) throw new Error("oidc_redirect_uri_invalid");
  return url.href;
}

export async function getOidcConfiguration(): Promise<oidc.Configuration> {
  const issuerValue = process.env.NEMATI_OIDC_ISSUER;
  const clientId = process.env.NEMATI_OIDC_CLIENT_ID;
  if (!issuerValue || !clientId || clientId.length > 255) throw new Error("oidc_not_configured");

  let issuer: URL;
  try { issuer = new URL(issuerValue); } catch { throw new Error("oidc_issuer_invalid"); }
  if (
    issuer.username || issuer.password || issuer.search || issuer.hash ||
    (issuer.protocol !== "https:" &&
      !(process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(issuer.hostname)))
  ) throw new Error("oidc_issuer_https_required");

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
