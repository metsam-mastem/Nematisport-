# Nematisport Native Clients

- `android/`: Kotlin + Jetpack Compose Android client.
- `windows/`: .NET 8 WPF Windows x64 client.

Both are remote clients. The initial vertical slice verifies the backend readiness endpoint. Native authentication and commerce workflows remain gated on the server-side bearer-token and public OIDC client work described in `docs/NATIVE-CLIENT-ARCHITECTURE.md`.

See:
- `docs/NATIVE-CLIENT-ARCHITECTURE.md`
- `docs/NATIVE-CLIENT-API-CONTRACT.md`
