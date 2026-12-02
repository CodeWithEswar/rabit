# Development, Clients, & Security Threats

## Commands

- Build content index + MCP binary: `pnpm build:mcp`
- Run HTTP server (`http://127.0.0.1:3100/mcp`): `pnpm dev:mcp` or `pnpm start:mcp`
- Run STDIO server: `pnpm mcp:stdio`
- Launch official MCP Inspector against STDIO server: `pnpm mcp:inspect`
- Run MCP test suite: `pnpm test:mcp`
- Dev web diagnostic workspace: `/design-system/playgrounds/mcp` (alias `/dev/mcp`, `NODE_ENV=development` only)

## Verified Local Client Configuration (STDIO — Public Docs)

```json
{
  "mcpServers": {
    "rabit": {
      "command": "node",
      "args": ["d:/Rabit/apps/mcp/dist/index.js", "--transport=stdio"]
    }
  }
}
```

Never place `SUPABASE_SECRET_KEY`, `SUPABASE_ACCESS_TOKEN`, or `AVATAR_SECRET` into client MCP config.

## Remote Streamable HTTP Clients

Remote clients supporting Streamable HTTP + OAuth 2.1 + RFC 9728 Protected Resource Metadata + PKCE connect to `https://mcp.<rabit-domain>/mcp` (`http://127.0.0.1:3100/mcp` locally). Clients that cannot support OAuth 2.1 PKCE discovery can still use public `docs:read` capabilities cleanly or local STDIO mode.

## Security Threat Model Summary

- **Invalid/Expired/ID Tokens & Audience Confusion**: Verified asymmetrically via JWKS + issuer/audience/sub checks; malformed/invalid `Authorization` headers return `401` + RFC 9728 `WWW-Authenticate`.
- **DNS Rebinding & Wildcard CORS**: Enforced allowlists on HTTP `Host` (`421`) and `Origin` (`403`); forwarded headers ignored unless `MCP_TRUST_PROXY=true`.
- **Path Traversal & Prompt Injection**: Strict doc slug regex blocking `..` / `\`; Markdown returned purely as data with `contentTrustNotice` and zero dynamic MDX execution.
- **Cross-Account Isolation & Privilege Escalation**: Policy evaluator uses only verified token `sub` + active `private.mcp_authorization_grants`; client inputs never select `userId`.
- **DoS & Log Secret Leakage**: `1MB` JSON body cap, `15s` execution timeouts with `AbortSignal`, per-principal/client/IP rate limiting (`60/min` public, `120/min` read, `20/min` write), deep redaction on stderr structured JSON logs.
