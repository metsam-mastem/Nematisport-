import test from "node:test";
import {DatabaseSync} from "node:sqlite";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase, openLocalDatabase, saveOrderInquiry, createCommerceOrder, createCartCheckoutRequest, consumeRateLimit, listCustomerCheckoutRequests, listCustomerOrders, listCustomerInquiries, listManagerCheckoutRequests, listManagerOrders, listManagerInquiries, updateManagerRequestItemReview, updateManagerInquiryStatus, updateManagerProductionStatus } from "./local-db.mjs";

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
 assert.ok(columns("order_inquiries").includes("manager_note"));
 assert.ok(columns("commerce_order_items").includes("production_status"));
 assert.ok(columns("cart_checkout_request_items").includes("review_status"));
}));

test("manager request reviews are scope-limited and aggregate request status",()=>withDatabase(filename=>{
 const db=openLocalDatabase(filename),now=new Date().toISOString();
 for(const [id,category,sku,price] of [["p-a","sportswear","A-1",100],["p-b","print","B-1",200]]){
  db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)").run(id,id,id,id,category,"active",now);
  db.prepare("INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)").run("v-"+id,id,sku,price,5,1);
 }
 const req=createCartCheckoutRequest({customerName:"Review customer",phone:"09120000000",idempotencyKey:"review-scope-key",items:[{variantId:"v-p-a",quantity:1},{variantId:"v-p-b",quantity:1}]},filename);
 const items=db.prepare("SELECT id,scope_id_snapshot FROM cart_checkout_request_items WHERE request_id=? ORDER BY scope_id_snapshot").all(req.id);
 const sport=items.find(x=>x.scope_id_snapshot==="sportswear"),print=items.find(x=>x.scope_id_snapshot==="print");
 assert.throws(()=>updateManagerRequestItemReview(req.id,sport.id,"accepted",null,["print"],"manager-print",filename),/forbidden_scope/);
 const first=updateManagerRequestItemReview(req.id,sport.id,"accepted","ready to quote",["sportswear"],"manager-sport",filename);
 assert.equal(first.scopeStatus,"accepted");assert.equal(Object.hasOwn(first,"requestStatus"),false);
 const second=updateManagerRequestItemReview(req.id,print.id,"rejected","not serviceable",["print"],"manager-print",filename);
 assert.equal(second.scopeStatus,"rejected");assert.equal(Object.hasOwn(second,"requestStatus"),false);
 assert.throws(()=>updateManagerRequestItemReview(req.id,sport.id,"rejected",null,["sportswear"],"manager-sport",filename),/invalid_review_transition/);
 const row=db.prepare("SELECT status FROM cart_checkout_requests WHERE id=?").get(req.id);
 assert.equal(row.status,"partially_accepted");
 const sportView=listManagerCheckoutRequests(["sportswear"],filename)[0],printView=listManagerCheckoutRequests(["print"],filename)[0];
 assert.equal(sportView.scope_status,"accepted");assert.equal(printView.scope_status,"rejected");
 assert.equal(Object.hasOwn(sportView,"status"),false);
 assert.equal(sportView.items[0].review_status,"accepted");
}));
test("manager inquiry workflow enforces allowed status transitions and scope",()=>withDatabase(filename=>{
 const inquiry=saveOrderInquiry({customer_name:"Inquiry customer",phone:"09120000000",email:null,inquiry_type:"apparel_custom",quantity:10,details:"Custom apparel request details"},filename);
 assert.throws(()=>updateManagerInquiryStatus(inquiry.id,"in_review",null,["print"],"manager-print",filename),/forbidden_scope/);
 assert.equal(updateManagerInquiryStatus(inquiry.id,"in_review","Review started",["sportswear"],"manager-sport",filename).status,"in_review");
 assert.equal(updateManagerInquiryStatus(inquiry.id,"quoted","Quote prepared",["sportswear"],"manager-sport",filename).status,"quoted");
 assert.equal(updateManagerInquiryStatus(inquiry.id,"accepted",null,["sportswear"],"manager-sport",filename).status,"accepted");
 assert.equal(updateManagerInquiryStatus(inquiry.id,"completed",null,["sportswear"],"manager-sport",filename).status,"completed");
 assert.throws(()=>updateManagerInquiryStatus(inquiry.id,"in_review",null,["sportswear"],"manager-sport",filename),/invalid_inquiry_transition/);
 assert.equal(listManagerInquiries(["sportswear"],filename)[0].status,"completed");
}));
test("production workflow is scope-limited and blocked until order payment is verified",()=>withDatabase(filename=>{
 const db=openLocalDatabase(filename),now=new Date().toISOString();
 db.prepare("INSERT INTO products(id,slug,name_fa,name_en,category,status,created_at) VALUES(?,?,?,?,?,?,?)").run("p-prod","prod","تولید","Production","sportswear","active",now);
 db.prepare("INSERT INTO product_variants(id,product_id,sku,price_toman,stock_quantity,is_active) VALUES(?,?,?,?,?,?)").run("v-prod","p-prod","PROD-1",500,5,1);
 const order=createCommerceOrder({customerName:"Production customer",phone:"09120000000",idempotencyKey:"production-key",items:[{variantId:"v-prod",quantity:1}]},filename);
 const item=db.prepare("SELECT id FROM commerce_order_items WHERE order_id=?").get(order.id);
 assert.throws(()=>updateManagerProductionStatus(order.id,item.id,"queued",null,["sportswear"],"manager-sport",filename),/order_not_paid/);
 db.prepare("UPDATE commerce_orders SET status='paid' WHERE id=?").run(order.id);
 assert.throws(()=>updateManagerProductionStatus(order.id,item.id,"queued",null,["print"],"manager-print",filename),/forbidden_scope/);
 assert.equal(updateManagerProductionStatus(order.id,item.id,"queued","Production queue",["sportswear"],"manager-sport",filename).productionStatus,"queued");
 assert.throws(()=>updateManagerProductionStatus(order.id,item.id,"ready",null,["sportswear"],"manager-sport",filename),/invalid_production_transition/);
 assert.equal(updateManagerProductionStatus(order.id,item.id,"in_production",null,["sportswear"],"manager-sport",filename).productionStatus,"in_production");
 assert.equal(listManagerOrders(["sportswear"],filename)[0].items[0].production_status,"in_production");
}));


test("creates private artwork metadata and append-only review event tables with bounded constraints",()=>withDatabase(filename=>{
 const db=openLocalDatabase(filename);
 const inquiry=saveOrderInquiry({customer_name:"Print Customer",phone:"+989121234567",email:null,inquiry_type:"print_job",quantity:10,details:"Artwork metadata schema probe"},filename,"owner-art");
 const now=new Date().toISOString();
 db.prepare("INSERT INTO artwork_assets(id,inquiry_id,owner_user_id,uploaded_by,original_name,extension,mime_type,byte_size,sha256,storage_provider,storage_key,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)")
  .run("asset-1",inquiry.id,"owner-art","owner-art","design.pdf","pdf","application/pdf",1024,"a".repeat(64),"private-test","quarantine/asset-1.pdf",now,now);
 const asset=db.prepare("SELECT upload_status,scan_status,content_status,review_status FROM artwork_assets WHERE id='asset-1'").get();
 assert.deepEqual({...asset},{upload_status:"quarantined",scan_status:"pending",content_status:"pending",review_status:"pending"});
 db.prepare("INSERT INTO artwork_review_events(id,artwork_asset_id,actor_user_id,decision,note,created_at) VALUES(?,?,?,?,?,?)")
  .run("review-1","asset-1","manager-1","changes_requested","Please increase resolution",now);
 assert.equal(db.prepare("SELECT COUNT(*) AS count FROM artwork_review_events WHERE artwork_asset_id='asset-1'").get().count,1);
 assert.throws(()=>db.prepare("UPDATE artwork_review_events SET note='mutated' WHERE id='review-1'").run(),/artwork_review_events_append_only/);
 assert.throws(()=>db.prepare("DELETE FROM artwork_review_events WHERE id='review-1'").run(),/artwork_review_events_append_only/);
 assert.throws(()=>db.prepare("DELETE FROM artwork_assets WHERE id='asset-1'").run(),/FOREIGN KEY constraint failed/);
 assert.throws(()=>db.prepare("INSERT INTO artwork_review_events(id,artwork_asset_id,actor_user_id,decision,created_at) VALUES(?,?,?,?,?)").run("bad-review","asset-1","manager-1","pending",now),/CHECK constraint failed/);
}));
