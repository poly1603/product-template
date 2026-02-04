FROM node:20-bookworm-slim

WORKDIR /repo

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/api/prisma apps/api/prisma

RUN pnpm install --filter @product-template/api... --frozen-lockfile

COPY apps/api apps/api

RUN pnpm -C apps/api prisma:generate
RUN pnpm -C apps/api build

EXPOSE 3000

CMD ["node", "apps/api/dist/main.js"]
