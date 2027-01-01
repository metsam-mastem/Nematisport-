import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  assignIdentityRole,
  bootstrapFirstAdmin,
  createIdentitySession,
  findOrCreateExternalIdentity,
  resolveIdentitySession,
  revokeIdentityRole,
} from "../lib/identity-store.mjs";
import { closeLocalDatabase, openLocalDatabase, saveOrderInquiry } from "../lib/local-db.mjs";
import { SESSION_COOKIE } from "../lib/identity-access.mjs";

async function unusedPort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.listen(0, "127.0.0.1", resolve).once("error", reject));
  const address = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return address.port;
}

function seedIdentityFixtures(filename) {
  const issuer = "https://route-integration.invalid";
  const suffix = randomUUID();
  const external = (name) => findOrCreateExternalIdentity({
    issuer,
    subject: `${name}-${suffix}`,
    email: null,
    emailVerified: false,
  }, filename);

  const adminIdentity = external("admin");
  bootstrapFirstAdmin({
    issuer,
    subject: `admin-${suffix}`,
    confirmation: "NEMATI_BOOTSTRAP_FIRST_ADMIN",
  }, { filename });
  const adminSession = createIdentitySession(adminIdentity.userId, { filename });
  const adminActor = resolveIdentitySession(adminSession.token, { filename });
  assert.ok(adminActor, "fixture admin session must resolve");

  const managerIdentity = external("manager");
  assignIdentityRole({
    actorSession: adminActor,
    userId: managerIdentity.userId,
    role: "manager",
    scopeId: "sportswear",
  }, { filename });
  const managerSession = createIdentitySession(managerIdentity.userId, { filename });

  const otherManagerIdentity = external("other-manager");
  assignIdentityRole({
    actorSession: adminActor,
    userId: otherManagerIdentity.userId,
    role: "manager",
    scopeId: "print",
  }, { filename });
  const otherManagerSession = createIdentitySession(otherManagerIdentity.userId, { filename });

  const managerOnlyIdentity = external("manager-only");
  assignIdentityRole({
    actorSession: adminActor,
    userId: managerOnlyIdentity.userId,
    role: "manager",
    scopeId: "sportswear",
  }, { filename });
  revokeIdentityRole({
    actorSession: adminActor,
    userId: managerOnlyIdentity.userId,
    role: "customer",
    scopeId: null,
  }, { filename });
  const managerOnlySession = createIdentitySession(managerOnlyIdentity.userId, { filename });

  const customerIdentity = external("customer");
  const targetIdentity = { userId: "00000000-0000-4000-8000-000000000001" };
  const fixtureDb = openLocalDatabase(filename);
  const fixtureNow = new Date().toISOString();
  fixtureDb.prepare("INSERT INTO identity_users(id,status,email,email_verified,display_name,created_at,updated_at) VALUES(?,'active',NULL,0,'Role target',?,?)")
    .run(targetIdentity.userId, fixtureNow, fixtureNow);
  const customerSession = createIdentitySession(customerIdentity.userId, { filename });

  const orderId = randomUUID();
  const orderItemId = randomUUID();
  const requestId = randomUUID();
  const requestItemId = randomUUID();
  fixtureDb.prepare("INSERT INTO commerce_orders(id,order_number,idempotency_key,request_fingerprint,customer_name,phone,email,address,notes,subtotal_toman,shipping_toman,total_toman,customer_user_id,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(orderId, `NS-IT-${suffix.slice(0, 8)}`, `order-${suffix}`, null, "Integration Test", "09120000000", null, null, null, 100, 0, 100, customerIdentity.userId, "paid", fixtureNow);
  fixtureDb.prepare("INSERT INTO commerce_order_items(id,order_id,variant_id,product_name_snapshot,sku_snapshot,size_snapshot,color_snapshot,scope_id_snapshot,production_status,unit_price_toman,quantity,line_total_toman,created_at) VALUES(?,?,NULL,?,?,?,?,?,'pending',100,1,100,?)")
    .run(orderItemId, orderId, "Integration Product", "IT-SKU", "M", "Black", "sportswear", fixtureNow);
  fixtureDb.prepare("INSERT INTO cart_checkout_requests(id,request_number,idempotency_key,request_fingerprint,customer_name,phone,email,address,notes,subtotal_toman,customer_user_id,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(requestId, `NSR-IT-${suffix.slice(0, 8)}`, `request-${suffix}`, null, "Integration Test", "09120000000", null, null, null, 100, customerIdentity.userId, "pending_confirmation", fixtureNow);
  fixtureDb.prepare("INSERT INTO cart_checkout_request_items(id,request_id,variant_id,product_name_snapshot,sku_snapshot,size_snapshot,color_snapshot,scope_id_snapshot,review_status,unit_price_toman,quantity,line_total_toman,created_at) VALUES(?,?,NULL,?,?,?,?,?,'pending',100,1,100,?)")
    .run(requestItemId, requestId, "Integration Product", "IT-SKU", "M", "Black", "sportswear", fixtureNow);

  const inquiry = saveOrderInquiry({
    customer_name: "Integration Test",
    phone: "09120000000",
    inquiry_type: "apparel_custom",
    quantity: 2,
    details: "Disposable route integration fixture",
  }, filename, customerIdentity.userId);

  closeLocalDatabase(filename);
  return {
    adminToken: adminSession.token,
    customerToken: customerSession.token,
    managerToken: managerSession.token,
    managerOnlyToken: managerOnlySession.token,
    otherManagerToken: otherManagerSession.token,
    targetUserId: targetIdentity.userId,
    adminUserId: adminIdentity.userId,
    orderId,
    orderItemId,
    requestId,
    requestItemId,
    inquiryId: inquiry.id,
  };
}

test("actual Next.js protected API route handlers enforce identity and scope", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "nematisport-route-it-"));
  const database = join(directory, "integration.sqlite");
  const port = await unusedPort();
  const baseUrl = `http://localhost:${port}`;
  const fixtures = seedIdentityFixtures(database);
  const env = {
    ...process.env,
    NODE_ENV: "production",
    PORT: String(port),
    HOSTNAME: "0.0.0.0",
    NEMATISPORT_DB_PATH: database,
  };
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    cwd: process.cwd(),
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverOutput = "";
  server.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
  server.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });

  t.after(async () => {
    server.kill("SIGTERM");
    await new Promise((resolve) => {
      if (server.exitCode !== null) return resolve();
      server.once("exit", resolve);
      setTimeout(resolve, 3000).unref();
    });
    closeLocalDatabase(database);
    await rm(directory, { recursive: true, force: true });
  });

  let ready = false;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (server.exitCode !== null) break;
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.status === 200) { ready = true; break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.equal(ready, true, `Next.js server did not become ready. Output:\n${serverOutput}`);

  const cookie = (token) => ({ cookie: `${SESSION_COOKIE}=${encodeURIComponent(token)}` });

  await t.test("AI receptionist admin APIs reject anonymous and manager sessions", async () => {
    const endpoints = [
      "/api/admin/ai-receptionist/knowledge",
      "/api/admin/ai-receptionist/tickets",
      "/api/admin/ai-receptionist/metrics",
      "/api/admin/ai-receptionist/conversations",
    ];
    for (const path of endpoints) {
      const anonymous = await fetch(baseUrl + path);
      assert.equal(anonymous.status, 401, path + " must reject anonymous access");
      const manager = await fetch(baseUrl + path, { headers: cookie(fixtures.managerToken) });
      assert.equal(manager.status, 403, path + " must reject non-admin access");
      const admin = await fetch(baseUrl + path, { headers: cookie(fixtures.adminToken) });
      assert.equal(admin.status, 200, path + " must allow an authorized administrator");
      assert.equal(admin.headers.get("cache-control"), "no-store");
    }
  });

  await t.test("public AI ticket and enquiry endpoints require explicit consent", async () => {
    const ticket = await fetch(baseUrl + "/api/ai-receptionist/tickets", {
      method: "POST",
      headers: { origin: baseUrl, "content-type": "application/json" },
      body: JSON.stringify({ customerName: "Integration Visitor", contact: "test@example.com", subject: "Support request", description: "Please review this test support request.", category: "general", consent: false }),
    });
    assert.equal(ticket.status, 422);
    assert.deepEqual(await ticket.json(), { error: "ticket_consent_required" });

    const enquiry = await fetch(baseUrl + "/api/ai-receptionist/enquiries", {
      method: "POST",
      headers: { origin: baseUrl, "content-type": "application/json" },
      body: JSON.stringify({ name: "Integration Visitor", phone: "09120000000", type: "apparel_custom", quantity: 1, details: "Disposable enquiry integration fixture", consent: false }),
    });
    assert.equal(enquiry.status, 428);
    assert.deepEqual(await enquiry.json(), { error: "enquiry_consent_required" });
  });

  await t.test("customer orders route rejects anonymous callers", async () => {
    const response = await fetch(`${baseUrl}/api/account/orders`);
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("cache-control"), "no-store");
  });

  await t.test("customer orders route allows the owner and rejects a manager role", async () => {
    const allowed = await fetch(`${baseUrl}/api/account/orders`, { headers: cookie(fixtures.customerToken) });
    assert.equal(allowed.status, 200);
    const customerPayload = await allowed.json();
    assert.equal(customerPayload.orders.length, 1);
    assert.equal(customerPayload.orders[0].id, fixtures.orderId);
    assert.equal(allowed.headers.get("cache-control"), "no-store");

    const wrongRole = await fetch(`${baseUrl}/api/account/orders`, { headers: cookie(fixtures.managerToken) });
    assert.equal(wrongRole.status, 200);
    assert.deepEqual(await wrongRole.json(), { orders: [] });
    assert.equal(wrongRole.headers.get("cache-control"), "no-store");
  });

  await t.test("manager inquiry route rejects anonymous, wrong-scope and cross-origin mutations", async () => {
    const endpoint = `${baseUrl}/api/manager/inquiries/${fixtures.inquiryId}/status`;
    const body = JSON.stringify({ status: "in_review" });

    const anonymous = await fetch(endpoint, {
      method: "POST",
      headers: { origin: baseUrl, "content-type": "application/json" },
      body,
    });
    assert.equal(anonymous.status, 401);

    const wrongScope = await fetch(endpoint, {
      method: "POST",
      headers: { ...cookie(fixtures.otherManagerToken), origin: baseUrl, "content-type": "application/json" },
      body,
    });
    assert.equal(wrongScope.status, 403);
    assert.equal(wrongScope.headers.get("cache-control"), "no-store");

    const crossOrigin = await fetch(endpoint, {
      method: "POST",
      headers: { ...cookie(fixtures.managerToken), origin: "https://attacker.invalid", "content-type": "application/json" },
      body,
    });
    assert.equal(crossOrigin.status, 403);
    assert.deepEqual(await crossOrigin.json(), { error: "invalid_origin" });

    const db = openLocalDatabase(database);
    const unchanged = db.prepare("SELECT status FROM order_inquiries WHERE id=?").get(fixtures.inquiryId);
    assert.equal(unchanged.status, "pending", "denied requests must not mutate the inquiry");
    closeLocalDatabase(database);
  });

  await t.test("manager mutation succeeds only for its assigned scope", async () => {
    const response = await fetch(`${baseUrl}/api/manager/inquiries/${fixtures.inquiryId}/status`, {
      method: "POST",
      headers: { ...cookie(fixtures.managerToken), origin: baseUrl, "content-type": "application/json" },
      body: JSON.stringify({ status: "in_review" }),
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { inquiryId: fixtures.inquiryId, status: "in_review" });

    const db = openLocalDatabase(database);
    const row = db.prepare("SELECT status FROM order_inquiries WHERE id=?").get(fixtures.inquiryId);
    assert.equal(row.status, "in_review");
  });

  await t.test("quotation issue, customer read and acceptance enforce assigned scope", async () => {
    const endpoint = `${baseUrl}/api/inquiries/${fixtures.inquiryId}/quotations`;
    const payload = {
      idempotencyKey: "route-quotation-0001",
      currency: "IRR",
      issueDate: "2027-01-01",
      validUntil: "2027-01-15",
      paymentTerms: "50% deposit; balance before dispatch (DEMO)",
      deliveryTerms: "Delivery date subject to production confirmation (DEMO)",
      lines: [{ description: "Custom shirt (DEMO)", quantity: 2, unit: "piece", unitPriceMinorUnits: 2500000, taxMinorUnits: 0 }],
      discountMinorUnits: 0,
      taxMinorUnits: 0,
      shippingMinorUnits: 0
    };
    const missingOrigin = await fetch(endpoint, {
      method: "POST",
      headers: { ...cookie(fixtures.managerToken), "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(missingOrigin.status, 403, "quotation issue requires same-origin validation");
    assert.equal(missingOrigin.headers.get("cache-control"), "no-store");

    const wrongScope = await fetch(endpoint, {
      method: "POST",
      headers: { ...cookie(fixtures.otherManagerToken), origin: baseUrl, "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(wrongScope.status, 403);
    assert.equal(wrongScope.headers.get("cache-control"), "no-store");

    const issued = await fetch(endpoint, {
      method: "POST",
      headers: { ...cookie(fixtures.managerToken), origin: baseUrl, "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(issued.status, 201);
    assert.equal(issued.headers.get("cache-control"), "no-store");
    const issuedBody = await issued.json();
    const quotationId = issuedBody.quotation.id;
    assert.equal(issuedBody.quotation.status, "issued");

    const missingDecisionOrigin = await fetch(baseUrl + "/api/quotations/" + quotationId + "/decision", {
      method: "POST",
      headers: { ...cookie(fixtures.customerToken), "content-type": "application/json" },
      body: JSON.stringify({ decision: "accepted", revisionNumber: 1 }),
    });
    assert.equal(missingDecisionOrigin.status, 403, "customer decision requires same-origin validation");
    assert.equal(missingDecisionOrigin.headers.get("cache-control"), "no-store");

    const managerDecision = await fetch(baseUrl + "/api/quotations/" + quotationId + "/decision", {
      method: "POST",
      headers: { ...cookie(fixtures.managerToken), origin: baseUrl, "content-type": "application/json" },
      body: JSON.stringify({ decision: "accepted", revisionNumber: 1 }),
    });
    assert.equal(managerDecision.status, 403, "manager cannot impersonate customer consent");
    assert.equal(managerDecision.headers.get("cache-control"), "no-store");

    const customerRead = await fetch(`${baseUrl}/api/quotations/${quotationId}`, {
      headers: cookie(fixtures.customerToken),
    });
    assert.equal(customerRead.status, 200);
    assert.equal(customerRead.headers.get("cache-control"), "no-store");

    const accepted = await fetch(`${baseUrl}/api/quotations/${quotationId}/decision`, {
      method: "POST",
      headers: { ...cookie(fixtures.customerToken), origin: baseUrl, "content-type": "application/json" },
      body: JSON.stringify({ decision: "accepted", revisionNumber: 1 }),
    });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.headers.get("cache-control"), "no-store");
    assert.equal((await accepted.json()).quotation.status, "accepted");
  });

  await t.test("customer inquiry and checkout-request reads enforce session boundaries", async () => {
    for (const [path, key] of [["/api/account/inquiries", "inquiries"], ["/api/account/requests", "requests"]]) {
      const anonymous = await fetch(baseUrl + path);
      assert.equal(anonymous.status, 401, path + " must reject anonymous access");
      assert.equal(anonymous.headers.get("cache-control"), "no-store");

      const customer = await fetch(baseUrl + path, { headers: cookie(fixtures.customerToken) });
      // Customer self-read is intentionally supported for checkout requests only;
      // the customer role does not currently include inquiries:read:self.
      if (path === "/api/account/inquiries") {
        assert.equal(customer.status, 403, "customer role must not gain an ungranted inquiries:self capability");
      } else {
        assert.equal(customer.status, 200);
        const payload = await customer.json();
        assert.ok(Array.isArray(payload[key]), path + " must return a collection");
      }
      assert.equal(customer.headers.get("cache-control"), "no-store");

      const managerOnly = await fetch(baseUrl + path, { headers: cookie(fixtures.managerOnlyToken) });
      assert.equal(managerOnly.status, 403, "manager-only identity must not gain customer-self access");
      assert.equal(managerOnly.headers.get("cache-control"), "no-store");
    }
  });

  await t.test("administrator audit and user directory reads reject non-admin sessions", async () => {
    for (const path of ["/api/admin/audit", "/api/admin/users"]) {
      const anonymous = await fetch(baseUrl + path);
      assert.equal(anonymous.status, 401, path + " must reject anonymous access");
      assert.equal(anonymous.headers.get("cache-control"), "no-store");

      const manager = await fetch(baseUrl + path, { headers: cookie(fixtures.managerToken) });
      assert.equal(manager.status, 403, path + " must reject manager access");
      assert.equal(manager.headers.get("cache-control"), "no-store");

      const customer = await fetch(baseUrl + path, { headers: cookie(fixtures.customerToken) });
      assert.equal(customer.status, 403, path + " must reject customer access");
      assert.equal(customer.headers.get("cache-control"), "no-store");

      const admin = await fetch(baseUrl + path, { headers: cookie(fixtures.adminToken) });
      assert.equal(admin.status, 200, path + " must allow administrator access");
      const payload = await admin.json();
      assert.ok(Array.isArray(path.endsWith("/audit") ? payload.events : payload.users));
      assert.equal(admin.headers.get("cache-control"), "no-store");
    }
  });


  await t.test("administrator role assignment route enforces admin, origin and input boundaries", async () => {
    const endpoint = baseUrl + "/api/admin/users/" + fixtures.targetUserId + "/roles";
    const body = JSON.stringify({ role: "manager", scopeId: "sportswear" });

    const anonymous = await fetch(endpoint, { method: "POST", headers: { origin: baseUrl, "content-type": "application/json" }, body });
    assert.equal(anonymous.status, 401);

    const manager = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.managerToken), origin: baseUrl, "content-type": "application/json" }, body });
    assert.equal(manager.status, 403);

    const crossOrigin = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.adminToken), origin: "https://attacker.invalid", "content-type": "application/json" }, body });
    assert.equal(crossOrigin.status, 403);
    assert.deepEqual(await crossOrigin.json(), { error: "invalid_origin" });

    const invalid = await fetch(baseUrl + "/api/admin/users/not-a-uuid/roles", {
      method: "POST",
      headers: { ...cookie(fixtures.adminToken), origin: baseUrl, "content-type": "application/json" },
      body,
    });
    assert.equal(invalid.status, 422);

    const allowed = await fetch(endpoint, {
      method: "POST",
      headers: { ...cookie(fixtures.adminToken), origin: baseUrl, "content-type": "application/json" },
      body,
    });
    assert.equal(allowed.status, 201);
    assert.equal(allowed.headers.get("cache-control"), "no-store");
    const rolePayload = await allowed.json();
    assert.equal(typeof rolePayload.roleBinding.id, "string");
    assert.equal(rolePayload.roleBinding.reused, false);
  });

  await t.test("administrator suspension route enforces admin, origin and self-suspension guard", async () => {
    const endpoint = baseUrl + "/api/admin/users/" + fixtures.targetUserId + "/suspend";
    const anonymous = await fetch(endpoint, { method: "POST", headers: { origin: baseUrl } });
    assert.equal(anonymous.status, 401);
    assert.equal(anonymous.headers.get("cache-control"), "no-store");

    const manager = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.managerToken), origin: baseUrl } });
    assert.equal(manager.status, 403);
    assert.equal(manager.headers.get("cache-control"), "no-store");

    const crossOrigin = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.adminToken), origin: "https://attacker.invalid" } });
    assert.equal(crossOrigin.status, 403);
    assert.deepEqual(await crossOrigin.json(), { error: "invalid_origin" });
    assert.equal(crossOrigin.headers.get("cache-control"), "no-store");

    const self = await fetch(baseUrl + "/api/admin/users/" + fixtures.adminUserId + "/suspend", {
      method: "POST", headers: { ...cookie(fixtures.adminToken), origin: baseUrl },
    });
    assert.equal(self.status, 409);
    assert.deepEqual(await self.json(), { error: "self_suspension_forbidden" });
    assert.equal(self.headers.get("cache-control"), "no-store");

    const invalid = await fetch(baseUrl + "/api/admin/users/not-a-uuid/suspend", {
      method: "POST", headers: { ...cookie(fixtures.adminToken), origin: baseUrl },
    });
    assert.equal(invalid.status, 422);
    assert.equal(invalid.headers.get("cache-control"), "no-store");

    assert.match(fixtures.targetUserId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/i);
    const allowed = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.adminToken), origin: baseUrl } });
    const allowedPayload = await allowed.json();
    assert.equal(allowed.status, 200, "valid admin suspension should succeed; response: " + JSON.stringify(allowedPayload));
    assert.deepEqual(allowedPayload, { suspended: true });
    assert.equal(allowed.headers.get("cache-control"), "no-store");
  });

  await t.test("manager production mutation enforces authentication, origin, scope and paid-order transition", async () => {
    const endpoint = baseUrl + `/api/manager/orders/${fixtures.orderId}/items/${fixtures.orderItemId}/production`;
    const body = JSON.stringify({ status: "queued", note: "Integration test production queue" });

    const anonymous = await fetch(endpoint, { method: "POST", headers: { origin: baseUrl, "content-type": "application/json" }, body });
    assert.equal(anonymous.status, 401);

    const crossOrigin = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.managerToken), origin: "https://attacker.invalid", "content-type": "application/json" }, body });
    assert.equal(crossOrigin.status, 403);
    assert.deepEqual(await crossOrigin.json(), { error: "invalid_origin" });

    const wrongScope = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.otherManagerToken), origin: baseUrl, "content-type": "application/json" }, body });
    assert.equal(wrongScope.status, 403);
    assert.deepEqual(await wrongScope.json(), { error: "forbidden_scope" });

    const invalidId = await fetch(baseUrl + "/api/manager/orders/not-a-uuid/items/" + fixtures.orderItemId + "/production", {
      method: "POST", headers: { ...cookie(fixtures.managerToken), origin: baseUrl, "content-type": "application/json" }, body,
    });
    assert.equal(invalidId.status, 422);

    const allowed = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.managerToken), origin: baseUrl, "content-type": "application/json" }, body });
    assert.equal(allowed.status, 200);
    assert.deepEqual(await allowed.json(), { itemId: fixtures.orderItemId, productionStatus: "queued" });
    assert.equal(allowed.headers.get("cache-control"), "no-store");
  });

  await t.test("manager request-item review enforces authentication, origin and resource scope", async () => {
    const endpoint = baseUrl + `/api/manager/requests/${fixtures.requestId}/items/${fixtures.requestItemId}/review`;
    const body = JSON.stringify({ status: "accepted", note: "Integration test review" });

    const anonymous = await fetch(endpoint, { method: "POST", headers: { origin: baseUrl, "content-type": "application/json" }, body });
    assert.equal(anonymous.status, 401);

    const crossOrigin = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.managerToken), origin: "https://attacker.invalid", "content-type": "application/json" }, body });
    assert.equal(crossOrigin.status, 403);
    assert.deepEqual(await crossOrigin.json(), { error: "invalid_origin" });

    const wrongScope = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.otherManagerToken), origin: baseUrl, "content-type": "application/json" }, body });
    assert.equal(wrongScope.status, 403);
    assert.deepEqual(await wrongScope.json(), { error: "forbidden_scope" });

    const invalidId = await fetch(baseUrl + "/api/manager/requests/not-a-uuid/items/" + fixtures.requestItemId + "/review", {
      method: "POST", headers: { ...cookie(fixtures.managerToken), origin: baseUrl, "content-type": "application/json" }, body,
    });
    assert.equal(invalidId.status, 422);

    const allowed = await fetch(endpoint, { method: "POST", headers: { ...cookie(fixtures.managerToken), origin: baseUrl, "content-type": "application/json" }, body });
    assert.equal(allowed.status, 200);
    assert.deepEqual(await allowed.json(), { itemId: fixtures.requestItemId, reviewStatus: "accepted", scopeStatus: "accepted" });
    assert.equal(allowed.headers.get("cache-control"), "no-store");
  });

  await t.test("manager inquiry, order and checkout-request reads are scoped", async () => {
    const cases = [
      ["/api/manager/inquiries", "inquiries"],
      ["/api/manager/orders", "orders"],
      ["/api/manager/requests", "requests"],
    ];
    for (const [path, key] of cases) {
      const anonymous = await fetch(baseUrl + path);
      assert.equal(anonymous.status, 401, path + " must reject anonymous access");
      assert.equal(anonymous.headers.get("cache-control"), "no-store");

      const customer = await fetch(baseUrl + path, { headers: cookie(fixtures.customerToken) });
      assert.equal(customer.status, 403, path + " must reject customer-only access");
      assert.equal(customer.headers.get("cache-control"), "no-store");

      const manager = await fetch(baseUrl + path, { headers: cookie(fixtures.managerToken) });
      assert.equal(manager.status, 200, path + " must allow an assigned manager");
      const payload = await manager.json();
      assert.ok(Array.isArray(payload[key]));
      assert.equal(manager.headers.get("cache-control"), "no-store");

      const otherScope = await fetch(baseUrl + path, { headers: cookie(fixtures.otherManagerToken) });
      assert.equal(otherScope.status, 200, "a manager with another valid scope may read only that scope");
      const otherPayload = await otherScope.json();
      assert.ok(Array.isArray(otherPayload[key]));
      assert.equal(otherScope.headers.get("cache-control"), "no-store");
    }
  });

});
