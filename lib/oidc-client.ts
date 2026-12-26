import * as oidc from "openid-client";
import { validateOidcIssuer, validateOidcRedirectUri } from "./oidc-security.mjs";
export { safeReturnPath } from "./oidc-security.mjs";

let configurationPromise: Promise<oidc.Configuration> | undefined;

export function getOidcRedirectUri(): string {
  return validateOidcRedirectUri(process.env.NEMATI_OIDC_REDIRECT_URI, {
    production: process.env.NODE_ENV === "production",
  });
}

export async function getOidcConfiguration(): Promise<oidc.Configuration> {
  const issuerValue = process.env.NEMATI_OIDC_ISSUER;
  const clientId = process.env.NEMATI_OIDC_CLIENT_ID;
  if (!clientId || clientId.length > 255) throw new Error("oidc_not_configured");
  const issuer = validateOidcIssuer(issuerValue, { production: process.env.NODE_ENV === "production" });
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
