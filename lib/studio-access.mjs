import { timingSafeEqual } from "node:crypto";

/** @param {string} configuredCode @param {string} suppliedCode */
export function verifyStudioAccessCode(configuredCode, suppliedCode) {
  if (typeof configuredCode !== "string" || !configuredCode || typeof suppliedCode !== "string" || !suppliedCode) return false;
  const expected = Buffer.from(configuredCode, "utf8");
  const supplied = Buffer.from(suppliedCode, "utf8");
  if (expected.length !== supplied.length) return false;
  return timingSafeEqual(expected, supplied);
}

/**
 * Production must fail closed when no access code is configured.
 * Development remains usable without a code unless one is configured.
 * @returns {"allowed" | "denied" | "not_configured"}
 */
export function resolveStudioAccess(configuredCode, suppliedCode, isProduction) {
  if (isProduction && !configuredCode) return "not_configured";
  if (!configuredCode) return "allowed";
  return verifyStudioAccessCode(configuredCode, suppliedCode) ? "allowed" : "denied";
}
