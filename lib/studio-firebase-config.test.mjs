import test from "node:test";
import assert from "node:assert/strict";
import { getFirebaseStudioConfig } from "./studio-firebase-config.mjs";

test("Firebase provider is disabled when any required public config value is missing", () => {
  const result = getFirebaseStudioConfig({
    NEXT_PUBLIC_FIREBASE_API_KEY: "public-key",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "project-id",
  });
  assert.equal(result.configured, false);
  assert.deepEqual(result.missing, [
    "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
    "NEXT_PUBLIC_FIREBASE_APP_ID",
    "NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY",
  ]);
});

test("Firebase provider returns public config and stable model default when complete", () => {
  const result = getFirebaseStudioConfig({
    NEXT_PUBLIC_FIREBASE_API_KEY: "public-key",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "example.firebaseapp.com",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "project-id",
    NEXT_PUBLIC_FIREBASE_APP_ID: "app-id",
    NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY: "recaptcha-site-key",
  });
  assert.equal(result.configured, true);
  assert.equal(result.model, "gemini-3.8-flash");
  assert.equal(result.firebaseConfig.apiKey, "public-key");
  assert.equal(result.recaptchaSiteKey, "recaptcha-site-key");
});

test("Firebase model override is accepted only as a safe model identifier", () => {
  const result = getFirebaseStudioConfig({
    NEXT_PUBLIC_FIREBASE_API_KEY: "public-key",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "example.firebaseapp.com",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "project-id",
    NEXT_PUBLIC_FIREBASE_APP_ID: "app-id",
    NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY: "recaptcha-site-key",
    NEXT_PUBLIC_FIREBASE_MODEL: "gemini-4-hydrogen",
  });
  assert.equal(result.model, "gemini-4-hydrogen");
  const invalid = getFirebaseStudioConfig({
    NEXT_PUBLIC_FIREBASE_API_KEY: "public-key",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "example.firebaseapp.com",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "project-id",
    NEXT_PUBLIC_FIREBASE_APP_ID: "app-id",
    NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY: "recaptcha-site-key",
    NEXT_PUBLIC_FIREBASE_MODEL: "bad model !",
  });
  assert.equal(invalid.configured, false);
  assert.equal(invalid.error, "firebase_model_configuration_invalid");
});
