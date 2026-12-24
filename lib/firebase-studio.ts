"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend, Schema, type FunctionDeclarationsTool } from "firebase/ai";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, type Auth, type User } from "firebase/auth";
import { buildStudioPrompt } from "@/lib/studio-context.mjs";
import { executeStudioTool } from "@/lib/studio-tools.mjs";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";
import { getFirebaseStudioConfig } from "@/lib/studio-firebase-config.mjs";

type PublicEnv = Record<string, string | undefined>;
const publicEnv: PublicEnv = {
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY: process.env.NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY,
  NEXT_PUBLIC_FIREBASE_MODEL: process.env.NEXT_PUBLIC_FIREBASE_MODEL,
};

let appCheckReady = false;
let authInstance: Auth | null = null;

export function isFirebaseStudioConfigured() {
  return getFirebaseStudioConfig(publicEnv);
}

export function getFirebaseStudioAuth() {
  if (typeof window === "undefined") throw new Error("firebase_studio_browser_only");
  const config = getFirebaseStudioConfig(publicEnv);
  if (!config.configured || !config.firebaseConfig) throw new Error("firebase_studio_not_configured");
  const app = getApps().length ? getApp() : initializeApp(config.firebaseConfig);
  if (!appCheckReady) {
    if (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG === "true") {
      (window as Window & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(config.recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
    appCheckReady = true;
  }
  authInstance ??= getAuth(app);
  return authInstance;
}

export function observeFirebaseStudioAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(getFirebaseStudioAuth(), callback);
}

export async function signInFirebaseStudio(email: string, password: string) {
  return signInWithEmailAndPassword(getFirebaseStudioAuth(), email.trim(), password);
}

export async function signOutFirebaseStudio() {
  return signOut(getFirebaseStudioAuth());
}

const studioTools: FunctionDeclarationsTool = {
  functionDeclarations: [
    {
      name: "lookup_catalog_item",
      description: "Look up a published Nematisport catalogue item by its exact product code. Returns source-backed name, brand, sizes and historical stock note; never a current price.",
      parameters: Schema.object({
        properties: { code: Schema.string({ description: "Exact catalogue product code, for example 35 or 44." }) },
      }),
    },
    {
      name: "list_service_catalog",
      description: "Retrieve Nematisport's published print and service categories plus in-house/outsourced verification constraints.",
      parameters: Schema.object({ properties: {} }),
    },
    {
      name: "get_order_workflow",
      description: "Retrieve the recommended order workflow, approval gates and operational constraints.",
      parameters: Schema.object({ properties: {} }),
    },
  ],
};

export async function generateFirebaseStudioResponse(input: {
  message: string;
  role: string;
  format: string;
  history: Array<{ role: "user" | "model"; text: string }>;
}) {
  const config = getFirebaseStudioConfig(publicEnv);
  if (!config.configured || !config.firebaseConfig) throw new Error("firebase_studio_not_configured");
  const auth = getFirebaseStudioAuth();
  if (!auth.currentUser) throw new Error("firebase_studio_auth_required");

  const app = getApps().length ? getApp() : initializeApp(config.firebaseConfig);
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const prompt = buildStudioPrompt(input);
  let toolsUsed = 0;
  const model = getGenerativeModel(ai, {
    model: config.model,
    systemInstruction: prompt,
    tools: [studioTools],
    generationConfig: { temperature: 0.65, maxOutputTokens: 4096 },
  });
  const chat = model.startChat();
  let result = await chat.sendMessage("Produce the requested output using the supplied business context and current request.");
  for (let round = 0; round < 3; round += 1) {
    const calls = result.response.functionCalls() ?? [];
    if (!calls.length) break;
    if (round === 2 || toolsUsed + calls.length > 4) throw new Error("studio_tool_limit_reached");
    const responses = calls.map((call) => {
      const args = call.args && typeof call.args === "object" ? call.args : {};
      const response = executeStudioTool(call.name, args as Record<string, unknown>, mediaCatalog.items);
      toolsUsed += 1;
      return {
        type: "functionResponse" as const,
        functionResponse: { name: call.name, response },
      };
    });
    result = await chat.sendMessage(responses);
  }
  const text = result.response.text().trim();
  if (!text) throw new Error("empty_model_response");
  return { text, model: config.model, toolsUsed };
}
