# Rabit assets

Run `pnpm dev` and open the [Asset library](http://localhost:3000/design-system/playgrounds/assets) to inspect the registry. The gallery shows SVGs against both Obsidian appearances, with one matching backdrop for fixed light and dark brand variants. It reads each file size from disk. Next.js recognizes `page.dev.tsx` only during development. Production requests to the gallery receive the application 404.

If Windows Application Control blocks the Turbo executable, start the web workspace with `pnpm --filter @rabit/web dev`.

## Artwork and appearance

The original vector drawings live in `scripts/rabit-art`. Shared rabbit anatomy and palette are in `geometry.mjs`, with scene-specific poses, objects, and composition in the category files. Each public SVG is standalone. Its embedded palette responds to `prefers-color-scheme` from the embedding image’s CSS `color-scheme`. The app inherits that value from Obsidian, and the gallery sets it per preview. The rabbit keeps dark facial features and a pale coat on both backgrounds. The adaptive symbols use the same mechanism to pick a contrasting ink.

The registry in `apps/web/src/lib/assets/registry.ts` describes the public SVGs and provides the lookup types. Use `RabitIllustration` with a registry name, `decorative` for illustrations that repeat nearby text, and `priority` for prominent art. Loading is lazy by default. Add `animate` for an asset with a motion preset. The loading state loops while visible, while welcome, coming soon, success, and celebration are one-shot. Reduced-motion settings suppress the animations.

Use `RabitBrand`, `RabitLogo`, `RabitWordmark`, or `RabitAppIcon` for brand assets. Use the typed `Icon` export from `@rabit/ui/icons` for interface controls. Functional icons are decorative by default, and a `label` gives a standalone icon an accessible name. Each feedback component uses its registry title and message by default. Pass `null` to omit either. For a click-handler action, compose the feedback component from a Client Component.

## Asset checks

```sh
pnpm assets:generate
pnpm assets:optimize
pnpm assets:validate
pnpm exec playwright install chromium
pnpm assets:contact-sheet
```

`assets:generate` regenerates the standalone SVGs from the vector source. `assets:optimize` applies the same SVGO configuration to the current files. `assets:validate` checks the registry, geometry markup, view boxes, accessibility descriptions, theme declarations, and unused files. `assets:contact-sheet` renders all registered assets, checks their SVG geometry bounds, and writes the contact sheet and category images under `artifacts/rabit-contact-sheet`.
