import { NextResponse } from "next/server";
import { getDatabasePath, openLocalDatabase } from "@/lib/local-db.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Minimal readiness probe: confirms the app can open and query its configured database. */
export function GET() {
  try {
    const database = openLocalDatabase(getDatabasePath());
    database.prepare("SELECT 1 AS ready").get();
    return NextResponse.json({ status: "ok" }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
