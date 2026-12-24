# Nematisport AI Studio

## Provider architecture

The Studio supports two provider modes:
- `legacy`: the existing server-side Gemini Interactions API adapter, gated by the server-only `STUDIO_ACCESS_CODE` and `GEMINI_API_KEY`.
- `firebase`: Firebase AI Logic Web SDK using the Google Gemini Developer API through Firebase's proxy gateway. The Gemini credential is Google-managed; no manually copied Gemini API key is placed in Vercel or the browser.

Select Firebase mode with `NEXT_PUBLIC_STUDIO_PROVIDER=firebase`. The legacy path remains available until Firebase project setup, authentication, App Check, and production smoke tests are complete.

## Firebase configuration

Add these public Firebase app configuration values to Vercel Preview and Production. They identify the Firebase app; they are not Gemini API credentials.

| Variable | Required | Description |
|---|---:|---|
| NEXT_PUBLIC_FIREBASE_API_KEY | Yes | Firebase Web API key |
| NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN | Yes | Firebase Auth domain |
| NEXT_PUBLIC_FIREBASE_PROJECT_ID | Yes | Firebase project ID |
| NEXT_PUBLIC_FIREBASE_APP_ID | Yes | Firebase Web App ID |
| NEXT_PUBLIC_FIREBASE_RECAPTCHA_ENTERPRISE_SITE_KEY | Yes | reCAPTCHA Enterprise Web site key registered with App Check |
| NEXT_PUBLIC_FIREBASE_MODEL | No | Default `gemini-3.8-flash` |
| NEXT_PUBLIC_STUDIO_PROVIDER | Yes for cutover | Set to `firebase` only after project setup |

Never put a Gemini API key, Firebase Admin private key, or App Check debug token in a `NEXT_PUBLIC_*` variable.

## Required Firebase Console setup

1. Create or select a Firebase project. Register a Web App and copy its public configuration.
2. Open AI Services → AI Logic and complete the guided setup using **Gemini Developer API**. Keep the Firebase project on **Spark** to retain the Gemini Developer API free tier. Do not link a Cloud Billing account unless separately approved.
3. Enable Authentication → Email/Password.
4. In Authentication Settings, disable end-user account creation and deletion. Create operator accounts manually in the Firebase Console. The Studio intentionally exposes sign-in only; it has no sign-up route. Add the production hostname and the stable Vercel Preview hostname to Firebase Authentication's authorized domains.
5. In AI Logic → Settings, enforce **Authenticated-users mode**. This makes Firebase Authentication credentials mandatory for all Firebase AI Logic inference requests in this project.
6. Register the Web App in App Check with a reCAPTCHA Enterprise score-based Web key. The key must include the Production and Preview hostnames that will actually be used. App Check is automatically enforced for Firebase AI Logic as of November 2, 2026.
7. Do not enable Replay Protection until the SDK is configured for limited-use App Check tokens and the full request path is verified.
8. Set Firebase AI Logic per-user request quota to an appropriate low value for an internal Studio (the default is 100 RPM and is too high for this workload).
9. Restrict the Firebase Web API key by HTTP referrer and API allowlist, including Firebase AI Logic and only the Firebase services actually used.

## Runtime behavior

- Firebase SDK: `firebase@^13.5.0`.
- Backend: `GoogleAIBackend` (Gemini Developer API), through Firebase AI Logic proxy.
- Model default: `gemini-3.8-flash`, configurable with `NEXT_PUBLIC_FIREBASE_MODEL`.
- App Check: `ReCaptchaEnterpriseProvider`; initialized before Firebase Auth and AI Logic.
- Authentication: Firebase Email/Password sign-in only. Operator accounts are provisioned manually; no public account-creation UI.
- Authenticated-users mode must be enforced in the Firebase Console; client-side sign-in alone is not the security boundary.
- Function calling: three bounded read-only local functions: catalogue lookup, service catalogue, order workflow. The data source is the published manifest and documented business workflow; these functions do not write to business systems.
- Tool limits: maximum four calls across up to three model rounds.
- Context: business prompt is supplied per request. No fine-tuning or model training.
- Chat history remains client-side and is not stored by the server.

## Security and cost boundaries

- Firebase App Check proves requests originate from the registered application; Firebase Authentication proves the caller has an authenticated Firebase account. Use both.
- Authenticated-users mode is project-wide. Do not enforce it in a Firebase project that hosts unrelated apps which cannot authenticate.
- Disable end-user account creation/deletion and provision operator users manually.
- Firebase AI Logic itself is free, but Gemini model usage follows the selected provider's pricing. The Gemini Developer API free tier is available on Spark without linking Cloud Billing. Linking billing moves Gemini Developer API use to pay-as-you-go.
- reCAPTCHA Enterprise assessments have their own quota and potential cost above the no-cost allowance. Check the current quota and pricing before high-volume use.
- Do not upgrade Firebase, enable Blaze, or incur paid usage without explicit approval.

## Local development

For local development, set `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG=true` in an untracked local environment file. The SDK will emit a debug token; register it in the Firebase Console and keep it out of source control and production. The production implementation always expects a valid reCAPTCHA Enterprise site key.

## Legacy fallback

Do not remove the legacy Gemini Interactions API route until Firebase setup is complete and a production smoke test confirms:
- Authenticated operator can sign in.
- Unauthenticated request is rejected by Firebase AI Logic.
- App Check token is accepted.
- Text response works.
- All three read-only function calls complete and return a final model response.
- Rate limits and quota errors are displayed correctly.
