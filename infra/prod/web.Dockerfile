FROM node:20-bookworm-slim AS builder

WORKDIR /repo

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/portal/package.json apps/portal/package.json
COPY apps/admin/package.json apps/admin/package.json

RUN pnpm install --filter @product-template/portal... --filter @product-template/admin... --frozen-lockfile

COPY apps/portal apps/portal
COPY apps/admin apps/admin

RUN pnpm -C apps/portal build
RUN pnpm -C apps/admin build

FROM nginx:1.27-alpine

COPY infra/prod/nginx.conf /etc/nginx/templates/default.conf.template

COPY --from=builder /repo/apps/portal/dist /usr/share/nginx/html
COPY --from=builder /repo/apps/admin/dist /usr/share/nginx/html/admin

EXPOSE 80
