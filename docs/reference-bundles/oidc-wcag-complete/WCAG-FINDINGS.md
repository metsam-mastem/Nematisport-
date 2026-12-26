# WCAG 2.2 Assessment — Imported Findings

**Source document:** NMS-A11Y-WCAG-001  
**Assessment date:** 2026-12-26  
**Method:** Static source review only  
**Target:** AA  
**Result:** PARTIAL — not a conformance claim

## P0
- Skip-to-content link is absent in the source assessment; add it to every applicable layout and ensure the target main landmark exists.
- English routes need correct document `lang` and `dir` at render time. A client-side post-hydration mutation is not equivalent to correct server-rendered document metadata.
- Persian account UI must display localized status labels rather than raw English state codes.

## P1
- Add `autocomplete` tokens to name, telephone, email and address fields.
- Confirm destructive administrator suspension before mutation.
- Cart drawer must support keyboard navigation, Escape dismissal, focus containment and focus restoration.
- Measure contrast for muted text and focus indicators on actual backgrounds.
- Ensure workflow controls meet WCAG 2.2 target-size minimums or a valid exception.
- Review admin table captions, header associations and responsive access.

## P2
- Add session-expiry warning UX where authoritative expiry is available.
- Verify reduced-motion behavior for immersive/WebGL content.
- Add automated axe checks and keyboard-only journeys to CI.
- Record one representative screen-reader pass and contrast evidence.

## Source assessment criteria
The package marked several areas PARTIAL or NOT RUN, including non-text contrast, text spacing, focus-not-obscured, keyboard paths, status messages, and accessible authentication. Do not upgrade any status without reproducible evidence.

## Required test journeys
1. Persian landing → store → cart → checkout request.
2. English landing → store → cart → checkout request (LTR).
3. Login → portal → account.
4. Manager request review status change.
5. Admin users table → suspend confirmation.

## Pass evidence
- Zero critical axe violations on all five journeys.
- Skip link visible on focus and moves focus to main content.
- Cart drawer never loses focus and restores focus on close.
- Status is understandable without color alone.
- Correct server-rendered language and direction.
- Keyboard and screen-reader notes attached to the QA-01 record.
