# Authentication, OAuth 2.1, & Permissions

## Identity & OAuth Flow

Rabit preserves one unified Google-only login and TOTP MFA system on the web application (`apps/web`).

1. External MCP clients discover `/.well-known/oauth-protected-resource` (`https://mcp.<rabit-domain>` or `http://127.0.0.1:3100`).
2. Protected Resource Metadata points to Supabase Auth's OAuth 2.1 Authorization Server (`/auth/v1`), which supports Authorization Code + PKCE (`S256`), JWKS signing (`/.well-known/jwks.json`), and Dynamic Client Registration (`/auth/v1/oauth/clients/register`).
3. Supabase redirects browsers to `${NEXT_PUBLIC_APP_URL}/oauth/consent?authorization_id=...`.
4. `/oauth/consent` enforces signed-in identity, verified MFA assurance (`aal2` when enrolled), and recent `authorize_mcp` verification via Rabit's `IdentityVerification` flow.
5. Approved client scopes are validated against `scopeRegistry` (only enabled scopes allowed; no wildcard grants) and stored in `private.mcp_authorization_grants`, while Supabase issues audience-scoped OAuth tokens.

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
