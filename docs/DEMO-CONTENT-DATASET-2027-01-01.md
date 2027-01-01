# Demo Content Dataset — Nematisport

**Dataset status:** DEMO ONLY — fictional sample content  
**Date:** 2027-01-01  
**Scope:** Commerce catalog, FAQ and accounting examples

## Safety boundary

- These records are fictional and are not statements about actual Nemati inventory, pricing, production capacity, delivery times, payment terms or financial activity.
- Demo products are unpublished, have no configured price and have zero stock. They must not be imported into a live catalog as sellable products.
- FAQ answers deliberately defer operational commitments to business confirmation.
- Demo accounting records use IRR (rial) integer amounts and balanced double-entry lines. They are not real transactions, tax advice, statutory books or opening balances.
- Do not connect this dataset to production seed jobs. Any future loader must require an explicit demo environment and refuse production.

## Included datasets

| File | Contents | Intended use |
|---|---|---|
| `demo/commerce/catalog.sample.json` | Five product/service concepts with draft variants | UI/catalog placeholders |
| `demo/commerce/faq.sample.json` | Five Persian/English FAQ entries | Receptionist and support content prototype |
| `demo/finance/ledger.sample.json` | Six accounts, one demo period and four balanced journals | Ledger UI, report and workflow prototypes |

## Content requiring business confirmation

- Actual product names, fabric composition, GSM, sizing, colors and SKU policy.
- Price list, currency display, tax treatment, stock quantities and availability.
- Minimum order quantities, production lead times, delivery coverage and shipping charges.
- Payment providers, settlement rules, refunds and invoice requirements.
- Approved chart of accounts, fiscal period, opening balances and accountant-approved accounting policies.

## Validation

The automated test suite checks dataset labels, catalog safety defaults, FAQ structure, account references, date bounds, unique journal IDs and debit/credit equality. It does not certify the business truth of any sample value.
