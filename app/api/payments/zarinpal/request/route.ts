import { NextResponse } from "next/server";
export const runtime="nodejs";
/** Local-only mode cannot receive a public payment gateway callback. */
export async function POST(){return NextResponse.json({error:"external_payment_disabled",detail:"Local mode stores orders in SQLite. Enable payment only after configuring a publicly reachable HTTPS callback."},{status:503});}
