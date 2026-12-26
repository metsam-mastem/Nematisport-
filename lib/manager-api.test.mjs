import test from "node:test";
import assert from "node:assert/strict";
import { createManagerMutationHandler } from "./manager-api.mjs";

const uuidA = "123e4567-e89b-42d3-a456-426614174000";
const uuidB = "223e4567-e89b-42d3-a456-426614174000";
const session = {
  sub: "oidc|manager-123",
  roleBindings: [{ role: "manager", scopeId: "sportswear" }],
};

const configs = [
  {
    name: "request review",
    permission: "orders:update:scope",
    idParams: ["requestId", "itemId"],
    statuses: ["accepted", "rejected"],
    invalidBodyError: "invalid_review_input",
    invalidStatusError: "invalid_review_status",
    fallbackError: "review_failed",
    errorStatuses: { forbidden_scope: 403, request_item_not_found: 404, invalid_review_transition: 409 },
    params: { requestId: uuidA, itemId: uuidB },
  },
  {
    name: "inquiry status",
    permission: "inquiries:update:scope",
    idParams: ["inquiryId"],
    statuses: ["in_review", "quoted", "accepted", "rejected", "completed"],
    invalidBodyError: "invalid_status_input",
    invalidStatusError: "invalid_inquiry_status",
    fallbackError: "inquiry_update_failed",
    errorStatuses: { forbidden_scope: 403, inquiry_not_found: 404, invalid_inquiry_transition: 409 },
    params: { inquiryId: uuidA },
  },
  {
    name: "production status",
    permission: "production:update:scope",
    idParams: ["orderId", "itemId"],
    statuses: ["queued", "in_production", "quality_check", "ready", "dispatched"],
    invalidBodyError: "invalid_production_input",
    invalidStatusError: "invalid_production_status",
    fallbackError: "production_update_failed",
    errorStatuses: { forbidden_scope: 403, order_item_not_found: 404, order_not_paid: 409, invalid_production_transition: 409 },
    params: { orderId: uuidA, itemId: uuidB },
  },
];

function makeDependencies(overrides = {}) {
  const calls = { getSession: 0, mutation: null };
  return {
    calls,
    getSession: async () => { calls.getSession += 1; return session; },
    authorizeAccess: (actor, permission, context) =>
      actor.roleBindings.some((binding) =>
        binding.role === "manager" &&
        binding.scopeId === context.scopeId &&
        ["orders:update:scope", "inquiries:update:scope", "production:update:scope"].includes(permission)),
    readJsonBody: async (request) => request.json(),
    mutate: (input) => { calls.mutation = input; return { ok: true }; },
    ...overrides,
  };
}

function makeRequest(body = { status: "accepted" }, headers = {}) {
  return new Request("https://app.example.test/api/manager/mutate", {
    method: "POST",
    headers: { origin: "https://app.example.test", "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

for (const config of configs) {
  test(`${config.name}: rejects invalid Origin before resolving identity`, async () => {
    const deps = makeDependencies();
    const handler = createManagerMutationHandler(config, deps);
    const response = await handler(
      makeRequest({ status: config.statuses[0] }, { origin: "https://attacker.example" }),
      { params: config.params },
    );
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "invalid_origin" });
    assert.equal(deps.calls.getSession, 0);
    assert.equal(deps.calls.mutation, null);
  });


  test(`${config.name}: rejects missing Origin before resolving identity`, async () => {
    const deps = makeDependencies();
    const handler = createManagerMutationHandler(config, deps);
    const response = await handler(
      makeRequest({ status: config.statuses[0] }, { origin: "" }),
      { params: config.params },
    );
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "invalid_origin" });
    assert.equal(deps.calls.getSession, 0);
    assert.equal(deps.calls.mutation, null);
  });

  test(`${config.name}: rejects overlong notes and malformed JSON before mutation`, async () => {
    const deps = makeDependencies();
    const handler = createManagerMutationHandler(config, deps);
    const longNote = await handler(
      makeRequest({ status: config.statuses[0], note: "x".repeat(1001) }),
      { params: config.params },
    );
    assert.equal(longNote.status, 422);
    assert.deepEqual(await longNote.json(), { error: "invalid_manager_note" });

    const malformed = new Request("https://app.example.test/api/manager/mutate", {
      method: "POST",
      headers: { origin: "https://app.example.test", "content-type": "application/json" },
      body: "{",
    });
    const badJson = await handler(malformed, { params: config.params });
    assert.equal(badJson.status, 400);
    assert.deepEqual(await badJson.json(), { error: "invalid_json" });
    assert.equal(deps.calls.mutation, null);
  });

  test(`${config.name}: anonymous caller receives 401 with same-origin request`, async () => {
    const deps = makeDependencies({ getSession: async () => null });
    const handler = createManagerMutationHandler(config, deps);
    const response = await handler(makeRequest({ status: config.statuses[0] }), { params: config.params });
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "unauthorized" });
    assert.equal(deps.calls.mutation, null);
  });

  test(`${config.name}: manager without the required scope receives 403`, async () => {
    const otherScope = { sub: "manager-other", roleBindings: [{ role: "manager", scopeId: "print" }] };
    const deps = makeDependencies({ getSession: async () => otherScope, authorizeAccess: () => false });
    const handler = createManagerMutationHandler(config, deps);
    const response = await handler(makeRequest({ status: config.statuses[0] }), { params: config.params });
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "forbidden" });
    assert.equal(deps.calls.mutation, null);
  });

  test(`${config.name}: validates identifiers and status before mutation`, async () => {
    const deps = makeDependencies();
    const handler = createManagerMutationHandler(config, deps);
    const invalidParams = Object.fromEntries(config.idParams.map((key) => [key, "not-a-uuid"]));
    const badId = await handler(makeRequest({ status: config.statuses[0] }), { params: invalidParams });
    assert.equal(badId.status, 422);
    const badStatus = await handler(makeRequest({ status: "admin" }), { params: config.params });
    assert.equal(badStatus.status, 422);
    assert.equal(deps.calls.mutation, null);
  });

  test(`${config.name}: derives actor and scope from session, ignores client authority fields`, async () => {
    const deps = makeDependencies();
    const handler = createManagerMutationHandler(config, deps);
    const response = await handler(
      makeRequest({ status: config.statuses[0], actorId: "attacker", scopes: ["admin"], ownerId: "other" }),
      { params: config.params },
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { ok: true });
    assert.equal(deps.calls.mutation.actorId, session.sub);
    assert.deepEqual(deps.calls.mutation.scopes, ["sportswear"]);
    assert.equal(Object.hasOwn(deps.calls.mutation, "ownerId"), false);
  });

  test(`${config.name}: maps out-of-scope database rejection to 403`, async () => {
    const deps = makeDependencies({
      mutate: () => { throw new Error("forbidden_scope"); },
    });
    const handler = createManagerMutationHandler(config, deps);
    const response = await handler(makeRequest({ status: config.statuses[0] }), { params: config.params });
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "forbidden_scope" });
  });
}
