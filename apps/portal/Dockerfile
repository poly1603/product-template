FROM node:20-bookworm-slim AS builder

WORKDIR /repo

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/portal/package.json apps/portal/package.json

RUN pnpm install --filter @product-template/portal... --frozen-lockfile

COPY apps/portal apps/portal

RUN pnpm -C apps/portal build

FROM nginx:1.27-alpine

COPY --from=builder /repo/apps/portal/dist /usr/share/nginx/html
COPY --from=builder /repo/apps/portal/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
