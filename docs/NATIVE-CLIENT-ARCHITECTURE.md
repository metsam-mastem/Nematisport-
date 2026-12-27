# Native Client Architecture

**Document ID:** NMS-CLIENT-ARCH-001  
**Decision:** Remote server-connected clients; native platform implementations.  
**Status:** Client foundations implemented; native authentication and business API integration are blocked pending server-side public-client support.

## 1. Platform decisions

| Platform | Technology | Distribution | Runtime |
|---|---|---|---|
| Android | Kotlin, Jetpack Compose, OkHttp | APK / AAB | Android 8.0+ (API 26) |
| Windows | .NET 8 WPF, HttpClient | Self-contained single-file EXE; MSI later | Windows x64 |
| Backend | Next.js 15 REST API | Server release bundle | Linux/Docker |

The Android and Windows clients are separate native applications. They do not embed the web application and do not share UI runtime code.

## 2. Network boundary

- Both clients communicate only with the public HTTPS API.
- Android requires HTTPS for all server endpoints. Windows permits HTTP only for loopback development endpoints.
- The API base URL is user-configurable; the clients do not ship with a production domain assumption.
- The first vertical slice checks `GET /api/health`.
- Client requests use bounded timeouts and do not log credentials or response bodies.
- Clients never connect directly to SQLite or PostgreSQL.

## 3. Authentication compatibility gate

The current web authentication flow uses OIDC Authorization Code + PKCE and an HttpOnly `nemati_session` cookie created by the web callback. Protected APIs currently resolve that cookie through server-side session lookup.

A native client cannot safely reuse a browser cookie jar or a confidential web client secret. Before enabling account, order, inquiry, manager or admin workflows, the backend must provide:

1. Separate OIDC public-client registrations for Android and Windows (Authorization Code + PKCE; no client secret).
2. A native redirect strategy (verified Android App Links/custom URI scheme and Windows loopback callback or registered URI).
3. Server-side bearer access-token validation and authorization using the existing role/scope model.
4. Short-lived access tokens, rotating refresh tokens, revocation, replay detection and session/device inventory.
5. Explicit CORS policy only for browser clients; native HTTP clients are not protected by CORS.
6. Negative integration tests for anonymous, wrong-role, wrong-owner, wrong-scope, expired/revoked token and refresh-token replay cases.

Do not store OIDC client secrets in either binary. Do not treat an unsigned JWT or client-supplied role as authorization. Until this gate is closed, the client only exposes server-health verification; authenticated workflows are intentionally unavailable.

## 4. API contract and compatibility

The clients use the same versioned API contract. Breaking response or authorization changes require a contract version change and compatibility review. The health endpoint currently returns `{"status":"ok"}` when the app can query its configured database, or HTTP 503 when unavailable.

The current business API has important operational constraints: SQLite is single-instance; purchase-request intake does not reserve stock; payment initiation/callback routes remain disabled. Native clients must not present unavailable payment or stock-reservation operations as active.

## 5. Build and signing

### Android
- Gradle Kotlin DSL, Android Gradle Plugin 8.7.3, Kotlin 2.0.21.
- CI produces an unsigned debug APK for smoke distribution.
- Production release must use a protected upload key, signing secrets, Play App Signing/AAB policy and an approved application ID.
- Never commit keystore files or passwords.

### Windows
- .NET 8 WPF, x64 self-contained single-file publish.
- CI produces a portable EXE bundle.
- Authenticode signing and MSI packaging require a protected code-signing certificate and are separate release gates.

## 6. Release evidence

Each platform artifact must record source commit, version, runtime target, build workflow, checksum and signing state. Unsigned artifacts must be labelled unsigned. A build artifact is not proof of installation on a physical device or production server.
