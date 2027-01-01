# Multi-stage production image for self-hosted Docker.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Ensure the standalone runtime has a public directory even when no public assets exist.
RUN mkdir -p public && npm run build

# CI-only fast path: package the already-built Next.js standalone artifact.
# The default runner stage below remains the self-contained local/self-hosted build path.
FROM node:22-bookworm-slim AS prebuilt-runner
WORKDIR /app
ENV NODE_ENV=production \\
    NEXT_TELEMETRY_DISABLED=1 \\
    PORT=3000 \\
    HOSTNAME=0.0.0.0 \\
    NEMATISPORT_DB_PATH=/data/nematisport.sqlite
RUN mkdir -p /data && chown node:node /data
COPY --from=prebuilt --chown=node:node /standalone ./
COPY --from=prebuilt --chown=node:node /static ./.next/static
COPY --chown=node:node public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    NEMATISPORT_DB_PATH=/data/nematisport.sqlite
RUN mkdir -p /data && chown node:node /data
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
