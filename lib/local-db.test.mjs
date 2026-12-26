import test from "node:test";
import {DatabaseSync} from "node:sqlite";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase, openLocalDatabase, saveOrderInquiry, createCommerceOrder, createCartCheckoutRequest, consumeRateLimit, listCustomerCheckoutRequests, listCustomerOrders, listCustomerInquiries, listManagerCheckoutRequests, listManagerOrders, listManagerInquiries } from "./local-db.mjs";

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


test("customer checkout requests are isolated by verified owner and manager lines by product scope",()=>withDatabase(filename=>{
 const db=openLocalDatabase(filename),now=new Date().toISOString();
 db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)").run("p-sport","sport","لباس","Sportswear","sportswear","active",now);
 db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)").run("p-print","print","چاپ","Print","print","active",now);
 db.prepare("INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)").run("v-sport","p-sport","S-1",100,5,1);
 db.prepare("INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)").run("v-print","p-print","P-1",200,5,1);
 const input={customerName:"Owner A",phone:"09120000000",idempotencyKey:"owner-scope-key",items:[{variantId:"v-sport",quantity:1},{variantId:"v-print",quantity:2}]};
 const request=createCartCheckoutRequest(input,filename,"user-a");
 assert.throws(()=>createCartCheckoutRequest(input,filename,"user-b"),/idempotency_key_payload_mismatch/);
 const own=listCustomerCheckoutRequests("user-a",filename);
 assert.equal(own.length,1);assert.equal(own[0].id,request.id);assert.equal(own[0].items.length,2);
 assert.equal(listCustomerCheckoutRequests("user-b",filename).length,0);
 const sport=listManagerCheckoutRequests(["sportswear"],filename),print=listManagerCheckoutRequests(["print"],filename);
 assert.equal(sport.length,1);assert.equal(sport[0].items.length,1);assert.equal(sport[0].items[0].scope_id_snapshot,"sportswear");assert.equal(sport[0].scoped_subtotal_toman,100);
 assert.equal(print.length,1);assert.equal(print[0].items.length,1);assert.equal(print[0].items[0].scope_id_snapshot,"print");assert.equal(print[0].scoped_subtotal_toman,400);
 assert.equal(Object.hasOwn(sport[0],"subtotal_toman"),false);
}));
test("customer inquiries are owner-filtered and manager inquiries are scope-filtered",()=>withDatabase(filename=>{
 const a=saveOrderInquiry({customer_name:"Customer A",phone:"09120000000",inquiry_type:"apparel_custom",quantity:10,details:"Custom sportswear inquiry"},filename,"user-a");
 const b=saveOrderInquiry({customer_name:"Customer B",phone:"09120000001",inquiry_type:"print_job",quantity:20,details:"Large print inquiry request"},filename,"user-b");
 assert.equal(listCustomerInquiries("user-a",filename).length,1);
 assert.equal(listCustomerInquiries("user-a",filename)[0].id,a.id);
 assert.equal(listCustomerInquiries("user-b",filename)[0].id,b.id);
 assert.equal(listManagerInquiries(["sportswear"],filename)[0].id,a.id);
 assert.equal(listManagerInquiries(["print"],filename)[0].id,b.id);
 assert.equal(listManagerInquiries(["wholesale"],filename).length,0);
}));
test("customer orders are owner-filtered and manager sees only scoped order lines",()=>withDatabase(filename=>{
 const db=openLocalDatabase(filename),now=new Date().toISOString();
 db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)").run("p-order","order-product","لباس","Order product","sportswear","active",now);
 db.prepare("INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)").run("v-order","p-order","ORDER-1",500,4,1);
 const order=createCommerceOrder({customerName:"Order Owner",phone:"09120000000",idempotencyKey:"owner-order-key",items:[{variantId:"v-order",quantity:2}]},filename,"user-order");
 const own=listCustomerOrders("user-order",filename);
 assert.equal(own.length,1);assert.equal(own[0].id,order.id);assert.equal(own[0].items[0].scope_id_snapshot,"sportswear");
 assert.equal(listCustomerOrders("other-user",filename).length,0);
 const manager=listManagerOrders(["sportswear"],filename);
 assert.equal(manager.length,1);assert.equal(manager[0].items.length,1);assert.equal(manager[0].scoped_total_toman,1000);
 assert.equal(listManagerOrders(["print"],filename).length,0);
}));

test("migrates existing commerce and inquiry tables with ownership and scope columns",()=>withDatabase(filename=>{
 const legacy=new DatabaseSync(filename);
 legacy.exec(`
 CREATE TABLE order_inquiries(id TEXT PRIMARY KEY,created_at TEXT NOT NULL);
 CREATE TABLE commerce_orders(id TEXT PRIMARY KEY,order_number TEXT,idempotency_key TEXT,created_at TEXT NOT NULL);
 CREATE TABLE cart_checkout_requests(id TEXT PRIMARY KEY,request_number TEXT,idempotency_key TEXT,created_at TEXT NOT NULL);
 `);
 legacy.close();
 const db=openLocalDatabase(filename);
 const columns=table=>db.prepare("PRAGMA table_info("+table+")").all().map(x=>x.name);
 assert.ok(columns("order_inquiries").includes("customer_user_id"));
 assert.ok(columns("order_inquiries").includes("scope_id"));
 assert.ok(columns("commerce_orders").includes("customer_user_id"));
 assert.ok(columns("cart_checkout_requests").includes("customer_user_id"));
 assert.ok(columns("commerce_order_items").includes("scope_id_snapshot"));
 assert.ok(columns("cart_checkout_request_items").includes("scope_id_snapshot"));
}));
