import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { buildStudioPrompt, extractStudioOutput, normalizeStudioRequest } from "@/lib/studio-context.mjs";
import { verifyStudioAccessCode } from "@/lib/studio-access.mjs";
import { executeStudioTool } from "@/lib/studio-tools.mjs";
import { createStudioFunctionResult, createStudioUserInput } from "@/lib/studio-interactions.mjs";
import mediaCatalog from "@/data/catalog/telegram-media-manifest.json";

export const runtime = "nodejs";
export const maxDuration = 30;\n\n/** Public, non-secret readiness signal for the Studio operator interface. */\nexport async function GET() {\n  const accessConfigured = Boolean(process.env.STUDIO_ACCESS_CODE);\n  const apiKeyConfigured = Boolean(process.env.GEMINI_API_KEY);\n  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";\n  return NextResponse.json({\n    provider: "Gemini Interactions API",\n    configured: accessConfigured && apiKeyConfigured,\n    accessConfigured,\n    apiKeyConfigured,\n    model,\n  }, { headers: { "Cache-Control": "no-store" } });\n}

const requestWindows = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const MAX_BODY_BYTES = 20_000;
const MAX_AGENT_TOOL_ROUNDS = 3;
const MAX_AGENT_TOOL_CALLS = 4;
const STUDIO_AGENT_TOOLS = [
  {
    type: "function",
    name: "lookup_catalog_item",
    description: "Look up a published Nematisport catalogue item by its exact product code. Returns source-backed name, brand, sizes and historical stock note; never a current price.",
    parameters: { type: "object", properties: { code: { type: "string", description: "Exact catalogue product code, for example 35 or 44." } }, required: ["code"] },
  },
  {
    type: "function",
    name: "list_service_catalog",
    description: "Retrieve Nematisport's published print and service categories plus in-house/outsourced verification constraints.",
    parameters: { type: "object", properties: {} },
  },
  {
    type: "function",
    name: "get_order_workflow",
    description: "Retrieve the recommended order workflow, approval gates and operational constraints.",
    parameters: { type: "object", properties: {} },
  },
];

function parseToolArguments(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}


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
    let conversationInput: unknown = prompt;
    let result: any = null;
    let totalToolCalls = 0;
    const signal = AbortSignal.timeout(25_000);

    for (let round = 0; round <= MAX_AGENT_TOOL_ROUNDS; round += 1) {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          model,
          store: false,
          system_instruction: "You are Nematisport Studio. Follow the supplied business context, role, output format, and factual constraints. Use the supplied read-only business functions when needed. Never attempt or claim external writes. Respond in the language of the user's request.",
          input: conversationInput,
          tools: STUDIO_AGENT_TOOLS,
          generation_config: {
            temperature: 0.65,
            max_output_tokens: 4096,
          },
        }),
        cache: "no-store",
        signal,
      });

      if (!response.ok) {
        const status = response.status;
        if (status === 429) return NextResponse.json({ error: "gemini_quota_exceeded" }, { status: 429 });
        if (status === 401 || status === 403) return NextResponse.json({ error: "gemini_authentication_failed" }, { status: 502 });
        return NextResponse.json({ error: "gemini_upstream_error" }, { status: 502 });
      }

      result = await response.json();
      const steps = Array.isArray(result?.steps) ? result.steps : [];
      const functionCalls = steps.filter((step: { type?: string }) => step.type === "function_call");

      if (functionCalls.length === 0) break;
      if (round === MAX_AGENT_TOOL_ROUNDS || totalToolCalls + functionCalls.length > MAX_AGENT_TOOL_CALLS) {
        return NextResponse.json({ error: "agent_tool_limit_reached" }, { status: 502 });
      }

      // Preserve every model step, including encrypted thought signatures, in stateless Interactions history.
      const history = Array.isArray(conversationInput)
        ? [...conversationInput, ...steps]
        : [createStudioUserInput(prompt), ...steps];

      if (functionCalls.some((call: { id?: string }) => typeof call.id !== "string" || !call.id)) {
        return NextResponse.json({ error: "invalid_agent_tool_call" }, { status: 502 });
      }

      const functionResults = functionCalls.map((call: { id?: string; name?: string; arguments?: unknown }) => {
        const toolName = typeof call.name === "string" ? call.name : "";
        const toolResult = executeStudioTool(toolName, parseToolArguments(call.arguments), mediaCatalog.items);
        return createStudioFunctionResult({
          callId: call.id ?? "",
          name: toolName,
          result: toolResult,
        });
      });

      totalToolCalls += functionCalls.length;
      conversationInput = [...history, ...functionResults];
    }

    const text = extractStudioOutput(result);
    if (!text) return NextResponse.json({ error: "empty_model_response" }, { status: 502 });
    return NextResponse.json({
      text,
      model,
      role: normalized.value.role,
      format: normalized.value.format,
      toolsUsed: totalToolCalls,
    });
  } catch {
    return NextResponse.json({ error: "gemini_unavailable" }, { status: 502 });
  }
}
