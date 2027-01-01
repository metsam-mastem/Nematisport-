import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (path) => JSON.parse(readFileSync(resolve(process.cwd(), path), "utf8"));
const catalog = read("demo/commerce/catalog.sample.json");
const faq = read("demo/commerce/faq.sample.json");
const ledger = read("demo/finance/ledger.sample.json");

test("all sample datasets are explicitly marked DEMO_ONLY", () => {
  for (const dataset of [catalog, faq, ledger]) assert.equal(dataset.dataset_type, "DEMO_ONLY");
});

test("sample catalog is safe by default and cannot be mistaken for live stock", () => {
  assert.ok(catalog.products.length >= 5);
  assert.equal(new Set(catalog.products.map((p) => p.slug)).size, catalog.products.length);
  for (const product of catalog.products) {
    assert.equal(product.status, "demo_unpublished");
    assert.equal(product.price_toman, null);
    assert.equal(product.stock_quantity, 0);
    for (const variant of product.variants) assert.equal(variant.is_active, false);
  }
});

test("sample FAQ contains Persian and English copy with confirmation boundaries", () => {
  assert.ok(faq.entries.length >= 5);
  assert.equal(new Set(faq.entries.map((entry) => entry.id)).size, faq.entries.length);
  for (const entry of faq.entries) {
    assert.ok(entry.question_fa.trim());
    assert.ok(entry.answer_fa.trim());
    assert.ok(entry.answer_en.trim());
    assert.equal(entry.requires_business_confirmation, true);
  }
});

test("sample finance journals reference known accounts and balance exactly", () => {
  const accountCodes = new Set(ledger.accounts.map((account) => account.code));
  assert.equal(ledger.currency, "IRR");
  assert.equal(ledger.currency_unit, "rial");
  assert.equal(new Set(ledger.accounts.map((account) => account.code)).size, ledger.accounts.length);
  assert.equal(new Set(ledger.journals.map((journal) => journal.id)).size, ledger.journals.length);
  for (const journal of ledger.journals) {
    assert.equal(journal.status, "demo_only");
    assert.ok(journal.date >= ledger.period.starts_on && journal.date <= ledger.period.ends_on);
    assert.ok(journal.lines.length >= 2);
    let debit = 0, credit = 0;
    for (const line of journal.lines) {
      assert.ok(accountCodes.has(line.account_code));
      assert.ok(Number.isSafeInteger(line.amount_minor_units) && line.amount_minor_units > 0);
      if (line.direction === "debit") debit += line.amount_minor_units;
      else if (line.direction === "credit") credit += line.amount_minor_units;
      else assert.fail("Unknown journal direction");
    }
    assert.equal(debit, credit, journal.id);
  }
});
