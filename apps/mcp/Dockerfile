FROM node:24-alpine AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@12.23.0 --activate

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/typescript-config ./packages/typescript-config
COPY packages/eslint-config ./packages/eslint-config
COPY packages/database ./packages/database
COPY packages/foundation ./packages/foundation
COPY packages/auth ./packages/auth
COPY packages/mcp-core ./packages/mcp-core
COPY apps/mcp ./apps/mcp
COPY apps/web/content/docs ./apps/web/content/docs
COPY scripts/generate-mcp-content-index.mjs ./scripts/generate-mcp-content-index.mjs
RUN pnpm install --frozen-lockfile --offline || pnpm install --frozen-lockfile
RUN node scripts/generate-mcp-content-index.mjs && pnpm --filter rabit-mcp build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV MCP_HOST=0.0.0.0
ENV MCP_PORT=3100
RUN addgroup --system --gid 1001 rabit && adduser --system --uid 1001 rabit
COPY --from=build /app ./
USER rabit
EXPOSE 3100
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3100/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "apps/mcp/dist/index.js"]
