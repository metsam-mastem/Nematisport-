import { NextResponse } from "next/server";
import { createCommerceOrder, consumeRateLimit } from "@/lib/local-db.mjs";
export const runtime = "nodejs";
type CheckoutInput = { customerName?: string; phone?: string; email?: string; address?: string; notes?: string; items?: Array<{variantId?: string;quantity?: number}>; idempotencyKey?: string };
export async function POST(request: Request) {
  const origin=request.headers.get("origin");
  if(origin){try{if(new URL(origin).origin!==new URL(request.url).origin)return NextResponse.json({error:"invalid_origin"},{status:403});}catch{return NextResponse.json({error:"invalid_origin"},{status:403});}}
  const clientKey=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||request.headers.get("x-real-ip")||"local-device";
  try{if(!consumeRateLimit("checkout",clientKey,5,15*60*1000))return NextResponse.json({error:"rate_limit_exceeded"},{status:429});}
  catch{return NextResponse.json({error:"local_storage_unavailable"},{status:503});}
  let input:CheckoutInput;
  try{input=await request.json();}catch{return NextResponse.json({error:"invalid_json"},{status:400});}
  const name=input.customerName?.trim()||"",phone=input.phone?.trim()||"",items=input.items||[];
  if(name.length<2||name.length>120||phone.length<8||phone.length>24||(input.email&&input.email.length>254)||(input.address&&input.address.length>1000)||(input.notes&&input.notes.length>2000)||!/^[0-9a-f-]{36}$/i.test(input.idempotencyKey||"")||!Array.isArray(items)||items.length<1||items.length>30||items.some(item=>!/^[0-9a-f-]{36}$/i.test(item.variantId||"")||!Number.isInteger(item.quantity)||(item.quantity||0)<1||(item.quantity||0)>1000))return NextResponse.json({error:"invalid_checkout_input"},{status:422});
  try{
    const order=createCommerceOrder({customerName:name,phone,email:input.email,address:input.address,notes:input.notes,idempotencyKey:input.idempotencyKey!,items:items.map(item=>({variantId:item.variantId!,quantity:item.quantity!}))});
    return NextResponse.json({order},{status:order.reused?200:201});
  }catch(error){const code=error instanceof Error?error.message:"order_creation_failed",known=["variant_unavailable","insufficient_stock","order_total_overflow"].includes(code);return NextResponse.json({error:known?code:"order_creation_failed"},{status:known?409:503});}
}
