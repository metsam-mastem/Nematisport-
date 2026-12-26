import * as oidc from "openid-client";

let configurationPromise: Promise<oidc.Configuration> | undefined;

export function safeReturnPath(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.length > 500 ||
    /[\\\u0000-\u001f\u007f]/.test(value) ||
    /%(?:5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(value)
  ) return "/account";

  try {
    const parsed = new URL(value, "https://nemati.invalid");
    if (parsed.origin !== "https://nemati.invalid" || !parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return "/account";
    }
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return "/account";
  }
}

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
