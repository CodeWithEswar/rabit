# Rabit workspace

Rabit is a modular monolith. `apps/web` is the deployable Next.js application and the default home for product features. Shared packages expose deliberate boundaries through workspace imports. Supabase provides the database and authentication infrastructure.

| Path                                                                  | Responsibility                                                                                  |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `apps/web/src/app`                                                    | App Router, metadata, root layout, and route boundaries                                         |
| `apps/web/src/providers`, `config`, `lib`, `styles`, `hooks`          | Application infrastructure, environment and appearance configuration, and reusable integrations |
| `apps/web/src/components`, `features`, `stores`, `types`              | Reserved app-level component, domain, state, and type boundaries                                |
| `apps/web/content/docs`                                               | Fumadocs content collection                                                                     |
| `apps/web/public/assets`                                              | Reserved brand, icon, mascot, landing, error, empty-state, and system-state assets              |
| `packages/ui`                                                         | Obsidian tokens, class merging, and shadcn targets                                              |
| `packages/foundation`                                                 | Shared validation, transport, storage, files, and interaction primitives                        |
| `packages/eslint-config`, `packages/typescript-config`                | Shared checks and compiler settings                                                             |
| `packages/database`, `auth`, `avatar`, `contracts`, `utils`, `config` | Reserved shared boundaries, with database types generated from local Supabase                   |
| `apps/workers`, `infrastructure`                                      | Future Cloudflare Worker code and Vercel/Cloudflare setup                                       |
| `supabase`, `tests/e2e`, `.github/workflows`                          | Local database configuration, browser checks, and CI                                            |

Reserved directories can be created as needed in a fresh checkout. Put architecture decisions in `docs/decisions` and contributor workflows in `docs/development`.

## Application providers

`AppProvider` mounts the theme boundary around server-rendered children. A feature can mount `QueryProvider` when it uses TanStack Query. Its browser cache is stable across renders and its server clients are isolated. `useAppearance` exposes a preference and setter for a future native radio group, select, or other labelled control. The root document uses `data-theme` and the browser’s `color-scheme` follows the resolved appearance.

Obsidian values live in `packages/ui/src/styles/theme.css` and map to Tailwind utilities through the web stylesheet. Use `min-w-0` on flex and grid children whose content can exceed their tracks. For a table or diagram that needs horizontal scrolling, use a labelled `scroll-region` wrapper and make it keyboard-focusable when necessary. Use `ring` or a comparably contrasting border when a control’s boundary is its only visible affordance.

Fumadocs defines the content collection with its GFM and Shiki defaults, plus `remark-math` and `rehype-katex`. KaTeX CSS should be loaded with documentation routes when they are introduced. `@orama/core` matches the search integration expected by Fumadocs 16.
