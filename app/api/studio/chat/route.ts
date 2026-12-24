import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { buildStudioPrompt, extractStudioOutput, normalizeStudioRequest } from "@/lib/studio-context.mjs";
import { verifyStudioAccessCode } from "@/lib/studio-access.mjs";

export const runtime = "nodejs";
export const maxDuration = 30;

const requestWindows = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const MAX_BODY_BYTES = 20_000;

function rateLimitKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return createHash("sha256").update(forwarded).digest("hex");
}

function isRateLimited(request: Request) {
  const now = Date.now();
  const key = rateLimitKey(request);
  const current = requestWindows.get(key);
  if (!current || current.resetAt <= now) {
    requestWindows.set(key, { count: 1, resetAt: now + WINDOW_MS });
    if (requestWindows.size > 2000) {
      for (const [entry, value] of requestWindows) if (value.resetAt <= now) requestWindows.delete(entry);
    }
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS_PER_WINDOW;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return NextResponse.json({ error: "origin_not_allowed" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "origin_not_allowed" }, { status: 403 });
    }
  }
  if (isRateLimited(request)) {
    return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429 });
  }

  let payload: unknown;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "request_too_large" }, { status: 413 });
    }
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const normalized = normalizeStudioRequest(payload);
  if (!normalized.ok || !normalized.value) {
    return NextResponse.json({ error: "error" in normalized ? normalized.error : "invalid_request" }, { status: 422 });
  }

  const configuredAccessCode = process.env.STUDIO_ACCESS_CODE;
  if (!configuredAccessCode) {
    return NextResponse.json({ error: "studio_access_not_configured", setup: "Add STUDIO_ACCESS_CODE as a server-only Vercel environment variable." }, { status: 503 });
  }
  const suppliedAccessCode = request.headers.get("x-studio-access-code") ?? "";
  if (!verifyStudioAccessCode(configuredAccessCode, suppliedAccessCode)) {
    return NextResponse.json({ error: "studio_access_denied" }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "gemini_not_configured", setup: "Add GEMINI_API_KEY as a server-only Vercel environment variable." }, { status: 503 });
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  if (!/^[a-zA-Z0-9._-]{3,80}$/.test(model)) {
    return NextResponse.json({ error: "gemini_model_configuration_invalid" }, { status: 500 });
  }

  const prompt = buildStudioPrompt(normalized.value);
  const endpoint = "https://generativelanguage.googleapis.com/v1beta/interactions";

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        model,
        store: false,
        system_instruction: "You are Nematisport Studio. Follow the supplied business context, role, output format, and factual constraints. Respond in the language of the user's request.",
        input: prompt,
        generation_config: {
          temperature: 0.65,
          max_output_tokens: 4096,
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) return NextResponse.json({ error: "gemini_quota_exceeded" }, { status: 429 });
      if (status === 401 || status === 403) return NextResponse.json({ error: "gemini_authentication_failed" }, { status: 502 });
      return NextResponse.json({ error: "gemini_upstream_error" }, { status: 502 });
    }

    const result = await response.json();
    const text = extractStudioOutput(result);

    if (!text) return NextResponse.json({ error: "empty_model_response" }, { status: 502 });
    return NextResponse.json({ text, model, role: normalized.value.role, format: normalized.value.format });
  } catch {
    return NextResponse.json({ error: "gemini_unavailable" }, { status: 502 });
  }
}
