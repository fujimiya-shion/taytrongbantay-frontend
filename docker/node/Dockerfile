# syntax=docker/dockerfile:1

# ============================================================
# Base
# ============================================================
FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1


# ============================================================
# Stage 1: dependencies (patches/ cần có trước npm ci vì postinstall chạy patch-package)
# ============================================================
FROM base AS deps
COPY package.json package-lock.json ./
COPY patches ./patches
RUN npm ci --no-audit --no-fund


# ============================================================
# Stage 2: build (output standalone)
# ============================================================
FROM base AS builder

# Version image + commit, do deploy.sh truyền vào. Dùng làm deploymentId của Next.js (chống lệch version
# khi rolling update: client gặp server khác version sẽ tải lại trang thay vì lỗi).
ARG APP_VERSION=dev
ENV NEXT_DEPLOYMENT_ID=${APP_VERSION}

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build \
    && rm -f .next/standalone/.env .next/standalone/.env.production


# ============================================================
# Stage 3: production — chỉ chứa standalone server, chạy user không phải root
# ============================================================
FROM node:24-alpine AS production

ARG APP_VERSION=dev
ARG VCS_REF=unknown

LABEL org.opencontainers.image.title="taytrongbantay-frontend" \
      org.opencontainers.image.source="https://github.com/fujimiya-shion/taytrongbantay-frontend" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.revision="${VCS_REF}"

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    APP_VERSION=${APP_VERSION} \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S app && adduser -S -G app -h /app app

COPY --from=builder --chown=app:app /app/public ./public
COPY --from=builder --chown=app:app /app/.next/standalone ./
COPY --from=builder --chown=app:app /app/.next/static ./.next/static

USER app

EXPOSE 3000

# /healthz không qua proxy/gateway và không gọi backend. wget có sẵn trong alpine (busybox).
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" >/dev/null || exit 1

CMD ["node", "server.js"]


# ============================================================
# Stage 4: development — next dev, mã nguồn mount từ host
# ============================================================
FROM base AS development
ENV NODE_ENV=development
EXPOSE 3000
CMD ["sh", "-c", "npm ci --no-audit --no-fund && npx next dev -H 0.0.0.0 -p 3000"]
