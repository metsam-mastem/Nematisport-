import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * This legacy endpoint reserves inventory but has no complete public lifecycle
 * for payment, expiry, cancellation and stock release. Keep it closed until that
 * lifecycle is implemented and independently verified.
 */
export async function POST() {
  return NextResponse.json(
    { error: "order_reservation_disabled" },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
