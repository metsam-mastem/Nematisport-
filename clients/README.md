# Nematisport Native Clients

- `android/`: Kotlin + Jetpack Compose Android client.
- `windows/`: .NET 8 WPF Windows x64 client.

Both are remote clients. The initial vertical slice verifies the backend readiness endpoint. Native authentication and commerce workflows remain gated on the server-side bearer-token and public OIDC client work described in `docs/NATIVE-CLIENT-ARCHITECTURE.md`.

See:
- `docs/NATIVE-CLIENT-ARCHITECTURE.md`
- `docs/NATIVE-CLIENT-API-CONTRACT.md`

## Build locally

Android (JDK 17, Android SDK 35, Gradle 8.11.1):

```bash
gradle -p clients/android testDebugUnitTest assembleDebug
```

Windows (Windows 10/11, .NET 8 SDK):

```powershell
dotnet test clients/windows/Nematisport.Windows.Tests/Nematisport.Windows.Tests.csproj -c Release
dotnet publish clients/windows/Nematisport.Windows/Nematisport.Windows.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true
```

Production Android signing and Windows Authenticode signing require protected CI secrets and are intentionally not committed.
