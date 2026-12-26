const IDENTITY_SURFACES = Object.freeze([
  "/portal",
  "/account",
  "/manager",
  "/admin",
  "/login",
  "/forbidden",
]);

/** Return true when shared commerce cart chrome should be visible. */
export function shouldShowCartChrome(pathname) {
  if (typeof pathname !== "string" || !pathname.startsWith("/")) return false;
  const route = pathname === "/en" ? "/" : pathname.startsWith("/en/") ? pathname.slice(3) : pathname;
  return !IDENTITY_SURFACES.some((prefix) => route === prefix || route.startsWith(prefix + "/"));
}

/** Resolve the document language and writing direction from the active route. */
export function getDocumentLocale(pathname) {
  const english = typeof pathname === "string" && (pathname === "/en" || pathname.startsWith("/en/"));
  return english ? { lang: "en", dir: "ltr" } : { lang: "fa-IR", dir: "rtl" };
}
