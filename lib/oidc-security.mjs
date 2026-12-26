export function safeReturnPath(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.length > 500 ||
    /[\\\u0000-\u001f\u007f]/.test(value) ||
    /%(?:5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(value)
  ) return "/account";
  try {
    const parsed = new URL(value, "https://nemati.invalid");
    if (parsed.origin !== "https://nemati.invalid" || !parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) return "/account";
    return parsed.pathname + parsed.search + parsed.hash;
  } catch { return "/account"; }
}

export function validateOidcRedirectUri(value, { production = false } = {}) {
  if (typeof value !== "string" || value.length > 2048) throw new Error("oidc_redirect_uri_invalid");
  let url;
  try { url = new URL(value); } catch { throw new Error("oidc_redirect_uri_invalid"); }
  const localHttp = !production && url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
  if (
    url.username || url.password ||
    url.pathname !== "/api/auth/callback" ||
    url.search || url.hash ||
    (url.protocol !== "https:" && !localHttp)
  ) throw new Error("oidc_redirect_uri_invalid");
  return url.href;
}

export function validateOidcIssuer(value, { production = false } = {}) {
  if (typeof value !== "string" || value.length > 500) throw new Error("oidc_issuer_invalid");
  let issuer;
  try { issuer = new URL(value); } catch { throw new Error("oidc_issuer_invalid"); }
  const localHttp = !production && issuer.protocol === "http:" && ["localhost", "127.0.0.1"].includes(issuer.hostname);
  if (
    issuer.username || issuer.password || issuer.search || issuer.hash ||
    (issuer.protocol !== "https:" && !localHttp)
  ) throw new Error("oidc_issuer_https_required");
  return issuer;
}
