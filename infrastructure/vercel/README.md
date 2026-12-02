# Vercel deployment

Import the `rabit` repository as a Next.js project with `apps/web` as its root directory. Enable access to source files outside the root directory so Vercel can read the workspace lockfile and shared packages. Select Node.js 24 and use the detected pnpm install and Next.js output directory. Use `turbo run build --filter=@rabit/web` if setting the build command explicitly.

Set `NEXT_PUBLIC_APP_URL` to the canonical production origin in the Production environment and to the intended preview origin in Preview. Configure both public Supabase variables together when an environment uses Supabase. Give Preview its own Supabase project or branch credentials. Add private variables to the relevant environment only when a feature needs them. Public Next.js variables are captured during the build, so redeploy after changing them.

Phase 01 prepares the repository for deployment. The dashboard settings are documented in Vercel’s [Turborepo guide](https://vercel.com/docs/monorepos/turborepo).
