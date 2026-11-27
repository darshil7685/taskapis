# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Build stage: install all deps, generate the Prisma client, compile Nest.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
RUN apk add --no-cache openssl
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx prisma generate && npm run build

# ---------------------------------------------------------------------------
# Runtime stage: production deps only (includes the prisma CLI for migrations).
# ---------------------------------------------------------------------------
FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl
WORKDIR /app

ENV NODE_ENV=production \
    PORT=4000 \
    CHECKPOINT_DISABLE=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Generate the client for this image's platform (linux-musl), not the host's.
COPY prisma ./prisma
RUN npx prisma generate

COPY --from=build /app/dist ./dist

USER node
EXPOSE 4000

# Long start period: the app retries RabbitMQ for ~20s before listening.
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" > /dev/null || exit 1

# Apply pending migrations, then hand PID 1 to node so signals reach it.
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
