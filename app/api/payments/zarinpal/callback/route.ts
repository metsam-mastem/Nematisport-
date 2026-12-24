import { NextResponse } from "next/server";
export const runtime="nodejs";
export async function GET(){return NextResponse.json({error:"external_payment_disabled",detail:"No external payment callback is active in local-only mode."},{status:503});}
