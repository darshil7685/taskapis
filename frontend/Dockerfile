# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Build stage: compile the React app to static files.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Base URL the browser uses for API calls. The default "/api" is proxied by
# nginx below, so the app and API share an origin (no CORS needed).
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

# ---------------------------------------------------------------------------
# Runtime stage: nginx serves the SPA and reverse-proxies /api to the backend.
# ---------------------------------------------------------------------------
FROM nginx:stable-alpine AS runtime

# Rendered into /etc/nginx/conf.d/default.conf at start-up by the image's
# envsubst entrypoint (only defined variables such as BACKEND_URL are replaced).
ENV BACKEND_URL=http://backend:4000
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz > /dev/null || exit 1
