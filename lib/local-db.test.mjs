import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase, openLocalDatabase, saveOrderInquiry, createCommerceOrder, createCartCheckoutRequest, consumeRateLimit } from "./local-db.mjs";

function withDatabase(run) {
  const directory=mkdtempSync(join(tmpdir(),"nematisport-db-")), filename=join(directory,"test.sqlite");
  try { return run(filename); } finally { closeLocalDatabase(filename); rmSync(directory,{recursive:true,force:true}); }
}
test("persists a validated enquiry in SQLite",()=>withDatabase((filename)=>{
  const result=saveOrderInquiry({customer_name:"Test Customer",phone:"+989121234567",email:null,inquiry_type:"wholesale",quantity:20,details:"Sample wholesale request details"},filename);
  const row=openLocalDatabase(filename).prepare("SELECT * FROM order_inquiries WHERE id=?").get(result.id);
  assert.equal(row.customer_name,"Test Customer"); assert.equal(row.quantity,20); assert.equal(row.status,"pending");
}));
test("creates an order using database prices and reserves stock atomically",()=>withDatabase((filename)=>{
  const db=openLocalDatabase(filename);
  db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)").run("p1","test-product","محصول آزمایشی","Test product","sportswear","active",new Date().toISOString());
  db.prepare("INSERT INTO product_variants(id,product_id,sku,size,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?,?)").run("v1","p1","SKU-1","L",125000,4,1);
  const order=createCommerceOrder({customerName:"Test Customer",phone:"09120000000",idempotencyKey:"test-idempotency-1",items:[{variantId:"v1",quantity:2}]},filename);
  assert.equal(order.total_toman,250000);
  assert.equal(db.prepare("SELECT stock_quantity FROM product_variants WHERE id='v1'").get().stock_quantity,2);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM commerce_order_items WHERE order_id=?").get(order.id).count,1);
}));
test("rejects insufficient stock without partial inventory reservation",()=>withDatabase((filename)=>{
  const db=openLocalDatabase(filename);
  db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)").run("p1","test-product","محصول آزمایشی","Test product","sportswear","active",new Date().toISOString());
  db.prepare("INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)").run("v1","p1","SKU-1",125000,1,1);
  assert.throws(()=>createCommerceOrder({customerName:"Test Customer",phone:"09120000000",idempotencyKey:"test-idempotency-2",items:[{variantId:"v1",quantity:2}]},filename),/insufficient_stock/);
  assert.equal(db.prepare("SELECT stock_quantity FROM product_variants WHERE id='v1'").get().stock_quantity,1);
}));
test("enforces a persistent rate limit per hashed client key",()=>withDatabase((filename)=>{
  assert.equal(consumeRateLimit("inquiry","127.0.0.1",2,60000,filename),true);
  assert.equal(consumeRateLimit("inquiry","127.0.0.1",2,60000,filename),true);
  assert.equal(consumeRateLimit("inquiry","127.0.0.1",2,60000,filename),false);
}));

test("records a cart checkout request using server prices without reserving stock",()=>withDatabase((filename)=>{
  const db=openLocalDatabase(filename);
  db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)")
    .run("p-cart","cart-product","محصول سبد","Cart product","sportswear","active",new Date().toISOString());
  db.prepare("INSERT INTO product_variants(id,product_id,sku,size,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?,?)")
    .run("v-cart","p-cart","SKU-CART","L",150000,5,1);
  const input={customerName:"Test Customer",phone:"09120000000",idempotencyKey:"cart-idempotency-1",
    items:[{variantId:"v-cart",quantity:1},{variantId:"v-cart",quantity:2}]};
  const first=createCartCheckoutRequest(input,filename);
  const second=createCartCheckoutRequest(input,filename);
  assert.equal(first.total_toman,450000);
  assert.equal(first.status,"pending_confirmation");
  assert.equal(first.reused,false);
  assert.equal(second.id,first.id);
  assert.equal(second.reused,true);
  assert.equal(db.prepare("SELECT stock_quantity FROM product_variants WHERE id='v-cart'").get().stock_quantity,5);
  const line=db.prepare("SELECT quantity,unit_price_toman,line_total_toman FROM cart_checkout_request_items WHERE request_id=?").get(first.id);
  assert.equal(line.quantity,3);
  assert.equal(line.unit_price_toman,150000);
  assert.equal(line.line_total_toman,450000);
}));

