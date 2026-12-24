# Railway deployment

## Runtime target

- Application: Next.js 15 / React 19
- Runtime: Node.js 22
- Build: `npm install && npm run build`
- Start: `npm run start`
- Configuration: repository-root `railway.json`
- Source branch: `main` after this deployment configuration is merged

Railway uses the Nixpacks builder. The app binds through Next.js to Railway's injected `PORT` environment variable.

## Connect GitHub

1. In Railway, open the `Nematisport Platform` project and its `production` environment.
2. Install/authorize the Railway GitHub App for the `metsam-mastem/Nematisport-` repository. Grant access to this repository only.
3. Create a service from GitHub and select `metsam-mastem/Nematisport-`, branch `main`.
4. Railway should detect `railway.json`, install dependencies, and run the configured build and start commands.
5. Generate a Railway public domain after the first successful deployment.
6. Set `APP_BASE_URL` to that exact HTTPS domain and redeploy.

GitHub App authorization is the recommended Railway-to-GitHub integration. An SSH key is not required for Railway to fetch this repository or deploy pushes. Do not paste a private SSH key into GitHub, Railway variables, or this repository. If SSH is separately needed for a developer workstation, generate the key on that device and add only its public key to GitHub.

## Environment variables

Configure values in Railway service Variables. Never commit real credentials.

| Variable | Use |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public Supabase publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase credential; keep private |
| `APP_BASE_URL` | Canonical deployed HTTPS URL |
| `ZARINPAL_MERCHANT_ID` | Only when merchant onboarding is complete |
| `ZARINPAL_SANDBOX` | Keep `true` for sandbox testing |
| `GEMINI_API_KEY` | Optional server-side Studio/AI integration |
| `GEMINI_MODEL` | Optional model selection |
| `STUDIO_ACCESS_CODE` | Optional Studio access control |
| `IDPAY_API_KEY`, `ZIBAL_MERCHANT`, `PAYPING_TOKEN`, `VANDAR_API_KEY` | Future payment adapters; configure only after provider approval |

Firebase client variables are commented out in `.env.example`; enable them only after Firebase Authentication and App Check are configured.

## Deployment checks

- GitHub Actions workflow `.github/workflows/ci.yml` runs tests, TypeScript checks, and a production build on pushes and pull requests.
- Verify the Railway deployment logs and public URL after the first build.
- Confirm the deployed storefront routes `/` and `/en`.
- Verify Supabase-backed enquiry submission only after the required variables and database migration are configured.
- Payment providers, admin authentication, checkout, and full order operations are not declared production-ready by this deployment configuration.

## Rollback

Use Railway's deployment history to redeploy the last known-good deployment. Revert configuration changes through Git rather than deleting existing project resources.
