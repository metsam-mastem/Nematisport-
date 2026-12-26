/** Normalize an untrusted post-login return path to a same-origin relative path. */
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
    if (parsed.origin !== "https://nemati.invalid" || !parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return "/account";
    }
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return "/account";
  }
}
