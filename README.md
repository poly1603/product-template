# product-template

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm (via Corepack)

### Install

```bash
corepack enable
pnpm install
```

### Development

Start all dev servers:

```bash
pnpm dev
```

Start only API:

```bash
pnpm dev --project api
```

Common local URLs (default):

- API: `http://localhost:3000`
- Admin: `http://localhost:5174`
- Portal: `http://localhost:5173`

## Scripts

- `pnpm dev` Start dev servers (API/Admin/Portal/Flutter)
- `pnpm build` Build all projects
- `pnpm lint` Run ESLint on the repository
- `pnpm typecheck` Run TypeScript typecheck across the workspace
- `pnpm deploy:run --help` Deployment entry

## Architecture Overview

This is a pnpm + turbo monorepo.

- `apps/api` NestJS API server
- `apps/admin` Vue + Vite admin panel
- `apps/portal` Vue + Vite portal
- `packages/*` Product modules and shared infrastructure

Both backend and admin are module-driven:

- Backend modules are composed via `apps/api/src/product.config.ts`
- Admin modules are composed via `apps/admin/src/product.config.ts`

## Environment Variables

See `.env.example`.

### Production CORS (Allowlist)

In production (`NODE_ENV=production`), the API requires an explicit allowlist.

- If `CORS_ORIGIN` is **missing** or set to `true`, the API will **deny all browser Origins** by default.
- Set `CORS_ORIGIN` to a comma-separated list:

```env
CORS_ORIGIN=https://admin.example.com,https://portal.example.com
```

## Notes

- Do not commit secrets. `.env` is gitignored.
- Staging/production credentials should be supplied via deployment platform secrets.