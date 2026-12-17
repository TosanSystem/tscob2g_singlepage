# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat openssl
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && (corepack prepare pnpm@12.28.0 --activate || npm install -g pnpm@12.28.0)
WORKDIR /app

# 1. Install dependencies (reused by migrator & builder)
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# 2. Dedicated migrator & idempotent seeder target
FROM deps AS migrator
COPY prisma ./prisma
COPY prisma.config.ts ./
ENV SEED_ONLY_IF_EMPTY=true
CMD ["sh", "-c", "pnpm db:migrate:deploy && node prisma/seed.mjs"]

# 3. Generate Prisma Client & build Next.js standalone bundle
FROM deps AS builder
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN DATABASE_URL="mysql://placeholder:placeholder@localhost:3306/tscob2g_singlepage" pnpm db:generate
RUN DATABASE_URL="mysql://placeholder:placeholder@localhost:3306/tscob2g_singlepage" pnpm build
RUN rm -f /app/.next/standalone/.env*

# 4. Minimal production runtime image
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
RUN mkdir -p .next/cache && chown -R nextjs:nodejs .next

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((r)=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
