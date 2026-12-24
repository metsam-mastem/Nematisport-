import { NextResponse } from "next/server";
import { buildStudioPrompt, normalizeStudioRequest } from "@/lib/studio-context.mjs";
import { resolveStudioAccess } from "@/lib/studio-access.mjs";
import { readJsonBody } from "@/lib/read-json-body.mjs";
import { consumeRateLimit } from "@/lib/local-db.mjs";

export const runtime = "nodejs";
export const maxDuration = 90;

const DEFAULT_BASE_URL = "http://127.0.0.1:8081/v1";

function getBaseUrl() {
  const value = process.env.LOCAL_LLM_BASE_URL || DEFAULT_BASE_URL;
  const parsed = new URL(value);
  if (!["127.0.0.1", "localhost", "[::1]", "::1"].includes(parsed.hostname)) {
    throw new Error("local_model_must_bind_to_loopback");
  }
  return value.replace(/\/$/, "");
}

function studioAccessRequired() {
  return process.env.NODE_ENV === "production" || Boolean(process.env.STUDIO_ACCESS_CODE);
}

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function GET() {
  const model = process.env.LOCAL_LLM_MODEL || "Qwen3-0.6B-Q4_K_M";
  const accessConfigured = Boolean(process.env.STUDIO_ACCESS_CODE);
  try {
    const base = getBaseUrl().replace(/\/v1$/, "");
    const response = await fetch(`${base}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    return NextResponse.json(
      {
        provider: "llama.cpp",
        configured: response.ok,
        accessRequired: studioAccessRequired(),
        accessConfigured,
        model,
        mode: "local",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        provider: "llama.cpp",
        configured: false,
        accessRequired: studioAccessRequired(),
        accessConfigured,
        model,
        mode: "local",
        error: "local_model_unavailable",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  }

  // This is a single-instance local app. Use a fixed key instead of trusting
  // spoofable X-Forwarded-For values; the SQLite limiter persists across restarts.
  try {
    if (!consumeRateLimit("studio_chat", "single-instance", 12, 60 * 1000)) {
      return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429 });
    }
  } catch {
    return NextResponse.json({ error: "local_storage_unavailable" }, { status: 503 });
  }

  const access = resolveStudioAccess(
    process.env.STUDIO_ACCESS_CODE || "",
    request.headers.get("x-studio-access-code") || "",
    process.env.NODE_ENV === "production",
  );
  if (access === "not_configured") {
    return NextResponse.json({ error: "studio_access_not_configured" }, { status: 503 });
  }
  if (access === "denied") {
    return NextResponse.json({ error: "studio_access_denied" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await readJsonBody(request, 32 * 1024);
  } catch (error) {
    const code = error instanceof Error ? error.message : "invalid_json";
    return NextResponse.json(
      { error: code === "request_too_large" ? code : "invalid_json" },
      { status: code === "request_too_large" ? 413 : 400 },
    );
  }

  const normalized = normalizeStudioRequest(payload);
  if (!normalized.ok || !normalized.value) {
    return NextResponse.json(
      { error: "error" in normalized ? normalized.error : "invalid_request" },
      { status: 422 },
    );
  }

  try {
    const base = getBaseUrl();
    const prompt = buildStudioPrompt({ ...normalized.value, message: "", history: [] });
    const history = normalized.value.history.map((item) => ({
      role: item.role === "user" ? "user" : "assistant",
      content: item.text.slice(0, 2000),
    }));
    const response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.LOCAL_LLM_MODEL || "local-model",
        messages: [
          { role: "system", content: prompt },
          ...history,
          { role: "user", content: normalized.value.message },
        ],
        temperature: 0.55,
        max_tokens: 1200,
        stream: false,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(80000),
    });
    if (!response.ok) {
      return NextResponse.json({ error: "local_model_request_failed" }, { status: 502 });
    }
    const result = await response.json();
    const text = result?.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) {
      return NextResponse.json({ error: "empty_model_response" }, { status: 502 });
    }
    return NextResponse.json({
      text: text.trim(),
      model: process.env.LOCAL_LLM_MODEL || "Qwen3-0.6B-Q4_K_M",
      provider: "llama.cpp",
      role: normalized.value.role,
      format: normalized.value.format,
      toolsUsed: 0,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message === "local_model_must_bind_to_loopback" ? message : "local_model_unavailable" },
      { status: 503 },
    );
  }
}
