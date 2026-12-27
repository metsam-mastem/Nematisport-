# Interactive Order and Consultation Studio

**Module:** NEM-ORD-STUDIO  
**Route:** `/studio`  
**Branch:** `feat/interactive-order-consultation-studio`  
**Baseline:** `main@f538d7612d51e80ffd2128bd8dfab8b42e09fcee`  
**Status:** Implementation committed to feature branch; CI and runtime acceptance pending.

## Objective

Provide a guided customer-facing workspace that combines order discovery, technical configuration, preliminary completeness evaluation, consultation capture and enquiry submission. This is an additive layer over the existing enquiry system.

## Implemented scope

- Four-step guided flow: project type, technical configuration, consultation/review and contact/submission.
- Separate technical field sets for custom apparel, print jobs and wholesale enquiries.
- Live order brief summary with a field-completeness percentage and explicit missing-information state.
- Client-side serialization into the existing `details` field, preserving the existing API and SQLite data contract.
- Submission through `POST /api/inquiries`; successful response displays the returned inquiry identifier.
- Responsive layout, Persian RTL, keyboard-operable controls and reduced-motion behavior inherited from platform CSS.
- Existing storefront custom-order CTA and navigation route to `/studio`.

## Data and trust boundaries

- No browser-provided price, discount, stock, production capacity, lead time or payment status is accepted as authoritative.
- The evaluation score measures information completeness only; it is not a technical feasibility, commercial approval or production-readiness score.
- The request remains an enquiry. It does not reserve inventory, create a paid order, trigger production or initiate payment.
- The existing enquiry endpoint validates and persists the serialized brief under the current 5,000-character details limit.
- Customer contact data remains subject to existing inquiry storage, authorization, retention and backup controls.

## Verification

- Added unit tests for missing apparel fields, print-specific inputs, invalid type/quantity and bounded serialization.
- Focused test, full test suite, typecheck, lint, build, route/browser E2E and real-device RTL acceptance: **NOT RUN** at the time this document was authored. CI results must be recorded before merge.
- No production deployment or database migration was performed.

## Follow-up acceptance

1. Confirm all CI checks on the PR head.
2. Exercise `/studio` at desktop and mobile widths in Persian RTL.
3. Verify a successful submission creates one inquiry and displays its exact identifier.
4. Verify invalid input and storage/rate-limit failures are shown without claiming submission success.
5. Confirm the manager inquiry workspace receives the brief and its technical detail text is readable.
6. Confirm the existing legacy enquiry form, checkout request and customer/manager access boundaries remain unchanged.
