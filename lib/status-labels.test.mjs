import test from "node:test";
import assert from "node:assert/strict";
import {labelStatus, STATUS_LABELS_FA} from "./status-labels.mjs";

test("maps known Persian workflow and account states",()=>{
  assert.equal(labelStatus("pending"),"در انتظار");
  assert.equal(labelStatus("paid"),"پرداخت‌شده");
  assert.equal(labelStatus("in_production"),"در حال تولید");
  assert.equal(labelStatus("suspended"),"تعلیق‌شده");
});

test("unknown states fall back to their original code",()=>{
  assert.equal(labelStatus("custom_state_xyz"),"custom_state_xyz");
});

test("English locale returns the code unchanged",()=>{
  assert.equal(labelStatus("pending","en"),"pending");
});

test("empty values have a neutral localized fallback",()=>{
  assert.equal(labelStatus(null),"نامشخص");
  assert.equal(labelStatus("","en"),"unknown");
});

test("status map is immutable",()=>{
  assert.equal(Object.isFrozen(STATUS_LABELS_FA),true);
});
