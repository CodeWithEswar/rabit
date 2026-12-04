# Rabit MCP Console

## Architecture & Routes

- **Console shell**: Built inside `@rabit/web` reusing `IdentityShell`, `@rabit/ui` Solid Bevel components, `@rabit/foundation` DataTable / API client / export / confirmation engines, `@rabit/content` (`CodeBlock`, `MarkdownRenderer`), and `useIdentityVerificationDialog` TOTP verification.
- **Routes**:
  - `/settings/mcp` — Overview (live server endpoint, `/health/ready` status probe, active capability counts, quick setup shortcuts, authorized app summary, recent activity)
  - `/settings/mcp/connections` & `/settings/mcp/connections/[id]` — Authorized OAuth 2.1 application grants, ownership-enforced grant details, single revocation, and revoke-all
  - `/settings/mcp/tools` — Schema-driven interactive Tool Explorer with JSON Schema forms, raw JSON mode, cancellation, and live execution
  - `/settings/mcp/resources` — Resource & parameterized URI template browser (`resources/read`)
  - `/settings/mcp/prompts` — Grounded prompt template inspector & argument renderer (`prompts/get`)
  - `/settings/mcp/activity` — Paginated telemetry log, detail drawer, latency & volume usage charts, CSV/JSON export
  - `/settings/mcp/permissions` — Shared scope catalog grouped by domain (`@rabit/mcp-core/contracts`)
  - `/settings/mcp/setup` — Publicly readable client setup guides (`Claude`, `Cursor`, `VS Code`, `ChatGPT`, `Antigravity`, `Custom MCP Client`)
  - `/settings/mcp/settings` — Personal explorer response, formatting, and telemetry preferences (`public.user_mcp_preferences`)

## Authorization & First-Party Explorer Model

- **External clients**: Connect over Streamable HTTP (`/mcp`) using Supabase OAuth 2.1 PKCE (`/oauth/consent` + TOTP verification + `private.mcp_authorization_grants`).
- **First-party explorer**: Mediated server-side by `/api/mcp/explorer` -> `executeConsoleProtocolRequest`, which establishes an in-memory `@modelcontextprotocol/sdk` client/server session, binds only explicit user-selected enabled scopes, accesses personal profile/theme tables through the signed-in user's RLS-enforced Supabase client (no service-role user impersonation), and logs metadata-only telemetry.

## Database & Privacy Boundaries

- **Migration `20261130031000_mcp_console.sql` & `20261130031500_mcp_console_grant_idx.sql`**:
  - `public.user_mcp_preferences` (user-scoped RLS).
  - `private.mcp_request_events` (RLS forced, no `anon`/`authenticated` grants, `service_role` RPC access scoped by `p_user_id`).
  - Only operational metadata (`client_id`, `capability_name`, `capability_type`, `outcome`, `auth_outcome`, `error_code`, `duration_ms`, `request_id`, `transport`, `occurred_at`) is persisted; private payloads, OAuth codes, refresh tokens, access tokens, and TOTP secrets are never stored in activity logs or browser storage.

## Verified Client Compatibility & Known Limitations

- **Verified**: Local STDIO binary (`node apps/mcp/dist/index.js --stdio`) & Streamable HTTP JSON-RPC (`@modelcontextprotocol/sdk@1.32.2` + `@modelcontextprotocol/inspector@2.17.0`), `tools/list`, `tools/call`, `resources/list`, `resources/read`, and `prompts/get`.
- **Documented OAuth 2.1 HTTP clients**: Remote connectors (`Claude`, `ChatGPT`, `Cursor`, `VS Code`, `Antigravity`) require a public HTTPS `NEXT_PUBLIC_MCP_URL`; loopback `http://127.0.0.1:3100/mcp` is usable only locally.
- **Provider scope adjustment**: Supabase OAuth 2.1 does not mutate scopes on an existing grant in-place; changing permissions revokes the grant in Rabit + Supabase so the client re-authorizes via `/oauth/consent`.
- **Live activity updates**: Uses visibility-aware 15s polling when `/settings/mcp/activity` is visible instead of an unauthenticated realtime channel.

## Deploy the MCP server on Vercel

1. Import the Rabit repository into a second Vercel project with Root Directory `apps/mcp`. Enable access to source files outside the Root Directory so the build can read workspace packages and published docs. The build generates the docs manifest and bundles `apps/mcp/server.ts` as a CommonJS Node.js entry point.
2. In the MCP project's environment variables, set `NEXT_PUBLIC_APP_URL` to `https://rabit1.vercel.app`, `NEXT_PUBLIC_SUPABASE_URL` to Rabit's Supabase project URL, and `SUPABASE_SECRET_KEY` as a sensitive variable. Enable Supabase OAuth 2.1 and use `/oauth/consent` as the authorization path. The MCP server derives the issuer from the Supabase project URL and its public origin from the Vercel deployment. Set `MCP_PUBLIC_URL` to the HTTPS origin if you serve MCP through a specific custom domain.
3. After the MCP deployment is ready, check that `/health/ready` reports `documentation: ready` and `oauth: configured`. Check that `/.well-known/oauth-protected-resource` advertises the HTTPS `/mcp` URL and the expected Supabase issuer.
4. Set `NEXT_PUBLIC_MCP_URL` in the Rabit web project's Production environment to the MCP project's HTTPS URL including `/mcp`. Redeploy the web project and confirm the URL appears in **Settings → MCP → Setup**. Connect a client through OAuth and run `search_docs` to verify the connection.
