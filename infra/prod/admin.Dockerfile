FROM node:20-bookworm-slim AS builder

WORKDIR /repo

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/admin/package.json apps/admin/package.json

RUN pnpm install --filter @product-template/admin... --frozen-lockfile

COPY apps/admin apps/admin

ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN pnpm -C apps/admin build

FROM nginx:1.27-alpine

COPY infra/prod/nginx.admin.conf /etc/nginx/templates/default.conf.template

COPY --from=builder /repo/apps/admin/dist /usr/share/nginx/html

EXPOSE 80
