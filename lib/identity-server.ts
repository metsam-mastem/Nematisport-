import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./identity-access.mjs";
import { resolveIdentitySession } from "./identity-store.mjs";
/** Server-only identity lookup. Session tokens are opaque and revocable in SQLite. */
export async function getCurrentIdentitySession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? resolveIdentitySession(token) : null;
}
