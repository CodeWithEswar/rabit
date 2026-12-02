# Rabit Universal Foundation

Rabit stays a modular monolith. The Next.js app owns routes, feature models, theme application, and Supabase integrations. `@rabit/ui` owns visual primitives and accessible overlays. `@rabit/content` owns document rendering and reading preferences. `@rabit/foundation` exposes shared contracts and services through explicit subpaths. Its transport, persistence, validation, and workflow logic run independently of React.

## Repository audit

The app already provides theme-aware Solid Bevel tokens, custom fonts, original SVGs, scoped motion, Radix overlays, Sonner feedback, Fumadocs search, a scoped TanStack Query provider, and browser and server Supabase clients. The current API surface serves content and diagram assets. Every existing playground uses development-only route extensions.

Theme and reading preferences already have real consumers and independent lifecycles. Theme configuration is schema-validated and synchronizes across tabs. Reading preferences accept and sanitize legacy snapshots. Font files already use IndexedDB. Keep the existing keys, migrations, settings, and provider ownership. Sharing file validation, clipboard, downloads, and persistence mechanics reduces duplication without moving feature schemas into the foundation.

## Boundaries

- Shared contracts are environment-neutral. Server credentials and authorization enforcement stay in the app’s server modules.
- Fetch transport normalizes failures at the boundary. Callers opt into retries for reads and select their own query caching policy.
- UI composition reuses shared accessible primitives. Form, workflow, and table state stay with their owners. Theme settings continue to come from the existing theme engine.
- Foundation Studio is compiled only in development. Its asset catalog uses the registered Rabit assets, and the server validates catalog requests. Local form and file examples keep their data on the device.
- Provider contracts cover future authenticated storage, permissions, event processing, and rate limits. Infrastructure should be implemented with its first real consumer.

## Application integrations

`config/features.ts` registers Foundation Studio availability. The playground header, page, iframe, and asset route use the same environment flag. Future account features must pair availability with separate server-side authorization checks.

The existing Supabase browser and server clients use the public publishable key. The server client loads the cookie session, and the proxy refreshes it. When database-backed features arrive, use generated table types, explicit field selections, bounded pagination, parameterized calls, and server transactions or database functions for atomic changes. Apply row-level security to each authenticated table.

The local structured logger is used by the asset API. It emits an allowlisted event shape and correlates validation failures with the request ID returned to the caller. External monitoring can subscribe when a service is configured. TanStack Query owns resource caching and invalidation. The current server catalog is read-only, and local reviews report the persistence result before showing success.
