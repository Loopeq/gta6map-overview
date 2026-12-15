# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY index.html tsconfig.json tsconfig.node.json vite.config.ts ./
COPY scripts/verify-deploy.mjs ./scripts/
COPY src/ ./src/
COPY public/ ./public/
RUN npm run build

FROM caddy:2-alpine
ENV XDG_CONFIG_HOME=/tmp/caddy-config XDG_DATA_HOME=/tmp/caddy-data
COPY docker/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/ /srv/mapgta6/
USER 10001:10001

EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
