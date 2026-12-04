# Authentication, OAuth 2.1, & Permissions

## Identity & OAuth Flow

Rabit preserves one unified Google-only login and TOTP MFA system on the web application (`apps/web`).

1. External MCP clients discover `/.well-known/oauth-protected-resource` (`https://mcp.<rabit-domain>` or `http://127.0.0.1:3100`).
2. Protected Resource Metadata points to Supabase Auth's OAuth 2.1 Authorization Server (`/auth/v1`), which supports Authorization Code + PKCE (`S256`), JWKS signing (`/.well-known/jwks.json`), and Dynamic Client Registration (`/auth/v1/oauth/clients/register`).
3. Supabase redirects browsers to `${NEXT_PUBLIC_APP_URL}/oauth/consent?authorization_id=...`.
4. `/oauth/consent` enforces signed-in identity, verified MFA assurance (`aal2` when enrolled), and recent `authorize_mcp` verification via Rabit's `IdentityVerification` flow.
5. Approved client scopes are validated against `scopeRegistry` (only enabled scopes allowed; no wildcard grants) and stored in `private.mcp_authorization_grants`, while Supabase issues audience-scoped OAuth tokens.

## Require sign-in for a deployment

Anonymous access to public documentation is enabled by default. Set `MCP_REQUIRE_AUTH=true` on an MCP deployment and redeploy it to require a bearer token for every MCP request, including `initialize` and `tools/list`. The server returns `401` with a `WWW-Authenticate` header that points clients to OAuth discovery. Once a user completes Rabit consent, their authorized client can appear under **Connected applications**.

Configure `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` for the hosted service. The issuer defaults to the Supabase Auth URL and can be set explicitly with `MCP_OAUTH_ISSUER`. The HTTP server requires a configured verifier before starting in this mode. The landing page, health endpoints, well-known metadata, CORS preflight, and local stdio remain available without sign-in. Leave `MCP_REQUIRE_AUTH=false` where anonymous clients need to keep using public docs.

## Enabled vs Planned Scopes

| Scope                                                                    | Status                    | Purpose                                                                      |
| ------------------------------------------------------------------------ | ------------------------- | ---------------------------------------------------------------------------- |
| `docs:read`                                                              | Enabled (`public`)        | Search published docs, read articles, subjects, chapters, examples, diagrams |
| `profile:read`                                                           | Enabled (`authenticated`) | Read own display name, username, bio, experience, opaque avatar reference    |
| `themes:read`                                                            | Enabled (`authenticated`) | Read own saved cloud themes and active appearance preferences                |
| `themes:write`, `learning:*`, `workspace:*`, `practice:*`, `community:*` | Disabled (`planned`)      | Held inactive until backing modules exist                                    |

## Database Security & Token Validation

- Token verification in `apps/mcp/src/auth/token-verifier.ts` validates JWT signatures against upstream JWKS (`jose`), issuer, audience, expiry, `sub` UUID, rejects ID tokens without client claims, and checks `public.service_get_mcp_grant(user_id, client_id)` (`revoked_at is null`) so grant revocation blocks further tool calls regardless of token TTL.
- `private.mcp_authorization_grants`, `private.mcp_operation_approvals`, and `private.mcp_idempotency_records` enable forced RLS with all direct privileges revoked from `anon` and `authenticated`.
