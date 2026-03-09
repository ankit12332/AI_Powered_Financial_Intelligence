# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI-Powered Financial Intelligence — a Turborepo monorepo with a NestJS backend and Next.js frontend.

## Build & Dev Commands

```bash
# Install dependencies
pnpm install

# Run all apps in development mode
pnpm dev

# Build all packages/apps
pnpm build

# Lint all packages/apps
pnpm lint

# Format code with Prettier
pnpm format

# Type-check all packages/apps
pnpm check-types
```

### Backend (`apps/backend/`) — NestJS 11

```bash
cd apps/backend
pnpm dev                # Dev mode with watch (also runs via pnpm dev from root)
pnpm start:dev          # Alias for dev mode
pnpm build              # nest build
pnpm test               # Jest unit tests
pnpm test:watch         # Jest watch mode
pnpm test:cov           # Coverage report
pnpm test:e2e           # End-to-end tests
pnpm lint               # ESLint with --fix
```

- Unit tests match `*.spec.ts` in `src/`
- E2E tests in `test/` directory with separate jest-e2e.json config
- Runs on PORT env var, defaults to 3001

### Frontend (`apps/frontend/`) — Next.js 16 + React 19

```bash
cd apps/frontend
pnpm dev                # Next.js dev server
pnpm build              # Next.js production build
pnpm lint               # ESLint
```

## Architecture

**Monorepo structure** managed by Turborepo + pnpm workspaces:

- `apps/backend/` — NestJS REST API (Express, TypeScript, Jest)
- `apps/frontend/` — Next.js App Router with shadcn/ui (Radix UI + Tailwind CSS 4 + HugeIcons)
- `packages/ui/` — Shared React component library (`@repo/ui`), imported as `@repo/ui/*` mapping to `src/*.tsx`
- `packages/eslint-config/` — Shared ESLint configs (`@repo/eslint-config`): `./base`, `./next-js`, `./react-internal`
- `packages/typescript-config/` — Shared TS configs (`@repo/typescript-config`): `base.json`, `nextjs.json`, `react-library.json`

## Key Conventions

- **Package manager:** pnpm 9 (do not use npm or yarn)
- **Frontend path aliases:** `@/*` maps to the frontend root (e.g., `@/components`, `@/lib/utils`)
- **shadcn/ui config:** Style is `radix-mira`, icon library is `hugeicons`, base color is `neutral` (see `apps/frontend/components.json`)
- **Backend patterns:** NestJS module/controller/service structure with decorators enabled
- **TypeScript:** Strict mode across all packages; target ES2022 (base), ES2023 (backend)
- **Turbo caching:** `dev` task is not cached; `build`, `lint`, `check-types` are cached. Build outputs include `.next/**` (frontend) and `dist/**` (backend)
- **Ports:** Frontend runs on 3000, backend on 3001
- **Lockfile:** Only the root `pnpm-lock.yaml` is used — do not add lockfiles inside individual apps
