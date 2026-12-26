# Railway deployment profile

Nematisport can be deployed as a hosted Node.js web application.

## Required configuration
- Connect the repository and select the intended production branch.
- Use Node.js 22 and install dependencies with npm ci.
- Build with npm run build and start with npm run start.
- Bind the application to the platform-provided PORT and host interface.
- Attach persistent storage for the configured SQLite database path, or migrate to a managed relational database before multi-instance scaling.
- Configure environment secrets through the hosting platform; never commit production values.
- Restrict ingress to HTTPS and configure trusted proxy behavior explicitly.

## Operational controls
- Verify health checks, logs, restart behavior and deployment rollback.
- Schedule database snapshots and perform a restore drill.
- Keep the application single-instance while using SQLite.
- Do not enable payments until public callback verification, replay protection and reconciliation pass.
- The native Android application is a separate future delivery target.

Railway, Vercel or another provider must be evaluated against persistent-storage guarantees, region, bandwidth, pricing, build limits and recovery requirements before production selection.
