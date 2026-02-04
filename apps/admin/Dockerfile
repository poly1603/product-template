FROM node:20-bookworm-slim AS builder

WORKDIR /repo

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/admin/package.json apps/admin/package.json

RUN pnpm install --filter @product-template/admin... --frozen-lockfile

COPY apps/admin apps/admin

RUN pnpm -C apps/admin build

FROM nginx:1.27-alpine

COPY --from=builder /repo/apps/admin/dist /usr/share/nginx/html
COPY --from=builder /repo/apps/admin/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
