import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Static regression contracts for protected Next.js API adapters.
 *
 * These checks guard route wiring and security gates. They are NOT runtime
 * route-adapter integration tests; those remain a separate release requirement.
 */
const root = process.cwd();
const read = (path) => readFileSync(resolve(root, path), "utf8");

const routes = [
  {
    path: "app/api/account/inquiries/route.ts",
    method: "GET",
    required: ["getCurrentIdentitySession", "authorizeAccess", '"inquiries:read:self"', "session.sub", "listCustomerInquiries", "Cache-Control"],
  },
  {
    path: "app/api/account/orders/route.ts",
    method: "GET",
    required: ["getCurrentIdentitySession", "authorizeAccess", '"orders:read:self"', "session.sub", "listCustomerOrders", "Cache-Control"],
  },
  {
    path: "app/api/account/requests/route.ts",
    method: "GET",
    required: ["getCurrentIdentitySession", "authorizeAccess", '"orders:read:self"', "session.sub", "listCustomerCheckoutRequests", "Cache-Control"],
  },
  {
    path: "app/api/admin/audit/route.ts",
    method: "GET",
    required: ["getCurrentIdentitySession", "authorizeAccess", '"audit:read"', "listIdentityAuditEvents", "Cache-Control"],
  },
  {
    path: "app/api/admin/users/route.ts",
    method: "GET",
    required: ["getCurrentIdentitySession", "authorizeAccess", '"roles:read"', "listIdentityUsers", "Cache-Control"],
  },
  {
    path: "app/api/admin/users/[userId]/roles/route.ts",
    methods: ["POST", "DELETE"],
    required: ["sameOrigin", "getCurrentIdentitySession", "authorizeAccess", "readJsonBody", "assignIdentityRole", "revokeIdentityRole", "UUID"],
  },
  {
    path: "app/api/admin/users/[userId]/suspend/route.ts",
    method: "POST",
    required: ["origin", "getCurrentIdentitySession", "authorizeAccess", '"account:suspend"', "suspendIdentityUser", "UUID"],
  },
  {
    path: "app/api/manager/inquiries/route.ts",
    method: "GET",
    required: ["getCurrentIdentitySession", "roleBindings", "authorizeAccess", '"inquiries:read:scope"', "listManagerInquiries", "Cache-Control"],
  },
  {
    path: "app/api/manager/inquiries/[inquiryId]/status/route.ts",
    method: "POST",
    required: ["createManagerMutationHandler", '"inquiries:update:scope"', "updateManagerInquiryStatus", "inquiryId"],
  },
  {
    path: "app/api/manager/orders/route.ts",
    method: "GET",
    required: ["getCurrentIdentitySession", "roleBindings", "authorizeAccess", '"orders:read:scope"', "listManagerOrders", "Cache-Control"],
  },
  {
    path: "app/api/manager/orders/[orderId]/items/[itemId]/production/route.ts",
    method: "POST",
    required: ["createManagerMutationHandler", '"production:update:scope"', "updateManagerProductionStatus", "orderId", "itemId"],
  },
  {
    path: "app/api/manager/requests/route.ts",
    method: "GET",
    required: ["getCurrentIdentitySession", "roleBindings", "authorizeAccess", '"orders:read:scope"', "listManagerCheckoutRequests", "Cache-Control"],
  },
  {
    path: "app/api/manager/requests/[requestId]/items/[itemId]/review/route.ts",
    method: "POST",
    required: ["createManagerMutationHandler", '"orders:update:scope"', "updateManagerRequestItemReview", "requestId", "itemId"],
  },
];

for (const route of routes) {
  test(`protected API contract: ${route.path}`, () => {
    const source = read(route.path);
    for (const method of route.methods ?? [route.method]) {
      assert.match(source, new RegExp(`export\\s+async\\s+function\\s+${method}\\s*\\(`), `missing ${method} handler`);
    }
    for (const marker of route.required) {
      assert.ok(source.includes(marker), `missing security/data contract marker: ${marker}`);
    }
  });
}
