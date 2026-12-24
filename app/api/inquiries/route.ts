import { NextResponse } from "next/server";
import { validateOrderInquiry } from "@/lib/order-inquiry.mjs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const input = payload as Record<string, unknown> | null;

  // Honeypot field: bots that fill hidden fields are silently rejected.
  if (input && typeof input === "object" && input.website) {
    return NextResponse.json({ accepted: true }, { status: 202 });
  }

  const validated = validateOrderInquiry(input);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 422 });
  }

  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!projectUrl || !publishableKey) {
    return NextResponse.json({ error: "inquiry_storage_not_configured" }, { status: 503 });
  }

  let endpoint: URL;
  try {
    endpoint = new URL("/rest/v1/order_inquiries", projectUrl);
  } catch {
    return NextResponse.json({ error: "storage_configuration_invalid" }, { status: 500 });
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${publishableKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(validated.value),
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ error: "inquiry_persistence_failed" }, { status: 502 });
    }

    return NextResponse.json({ accepted: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "inquiry_storage_unavailable" }, { status: 502 });
  }
}
