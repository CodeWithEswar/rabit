# Rabit

Learn. Build. Evolve.

Rabit is a computer science documentation and learning platform. The homepage tells a four-chapter, scroll-driven particle story. Published guides live at `/docs`.

## Local development

Use Node.js 24.15 or newer on the 24.x line and pnpm 12.23.0. Run these commands from the repository root with Corepack available.

```sh
corepack enable pnpm
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The homepage and documentation work with the default environment. To set application variables, copy `.env.example` to `apps/web/.env.local`. Keep private values in server environment configuration.

Next.js uses Webpack for development and production builds because the Turbopack CSS worker failed on the Windows development host.

## Checks

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm format` and `pnpm lint:fix` apply formatting and lint fixes. `pnpm clean` removes the application build and caches. For a production browser run, build first and set `PLAYWRIGHT_USE_PRODUCTION=1` for `pnpm test:e2e`.

## Local Supabase

The Supabase CLI is pinned in the workspace. With a Docker-compatible runtime running, use `pnpm exec supabase start`, then copy the local API URL and publishable key from `pnpm exec supabase status` into `apps/web/.env.local`. Run `pnpm db:types` to generate types for the local public schema at `packages/database/src/database.types.ts`. Run `pnpm exec supabase stop` when finished.

The browser and request-scoped server clients use the publishable key. The Next.js proxy refreshes the cookie session when both public Supabase values are set.

- [Workspace architecture](docs/architecture/workspace.md)
- [Rabit brand assets and gallery](docs/development/rabit-assets.md)
- [Design-system reference](http://localhost:3000/design-system)
- [Rabit documentation](http://localhost:3000/docs)
- [Motion playground](http://localhost:3000/design-system/playgrounds/motion)
- [Particle playground](http://localhost:3000/design-system/playgrounds/particles)
- [Scrollbar playground](http://localhost:3000/design-system/playgrounds/scrollbar)
- [Markdown and MDX authoring](docs/development/content-authoring.md)
- [Vercel deployment](infrastructure/vercel/README.md)
- [Cloudflare infrastructure](infrastructure/cloudflare/README.md)
