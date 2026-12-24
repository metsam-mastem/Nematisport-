const REQUIRED = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
  "NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY",
];

export function getFirebaseStudioConfig(env = {}) {
  const missing = REQUIRED.filter((key) => typeof env[key] !== "string" || !env[key].trim());
  const model = env.NEXT_PUBLIC_FIREBASE_MODEL || "gemini-3.8-flash";
  if (!/^[a-zA-Z0-9._-]{3,80}$/.test(model)) {
    return { configured: false, missing, error: "firebase_model_configuration_invalid", model: "gemini-3.8-flash" };
  }
  return {
    configured: missing.length === 0,
    missing,
    model,
    recaptchaSiteKey: env.NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY || "",
    firebaseConfig: {
      apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
      authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
      projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
      appId: env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
    },
  };
}
