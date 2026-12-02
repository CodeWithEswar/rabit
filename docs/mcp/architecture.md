# Rabit MCP Architecture

- **Product**: Rabit MCP (`rabit`, `v1.0.0`)
- **Packages**: `@rabit/mcp-core` (protocol registry, policies, scopes, content/Orama index, structured logging, metrics) and `rabit-mcp` (`apps/mcp`, independently deployable HTTP/STDIO gateway)
- **Protocol Revision**: Official `@modelcontextprotocol/sdk` (`1.32.2`, negotiating revision `2025-11-25`)
- **Transports**:
  - **Streamable HTTP (`POST/GET/DELETE /mcp`)**: Stateless per-request `StreamableHTTPServerTransport` (`sessionIdGenerator: undefined`). Each HTTP request instantiates an isolated server+transport bound solely to that request's verified principal so concurrent users never share state or depend on process-local session maps.
  - **STDIO (`node apps/mcp/dist/index.js --transport=stdio`)**: JSON-RPC framing on `stdout`, structured redacted JSON logs exclusively on `stderr`, defaulting to public documentation capabilities without embedding production secrets.
- **Documentation Integration**: Reads published articles from `apps/web/content/docs` (or the build artifact `apps/mcp/.generated/docs-manifest.json` created via `scripts/generate-mcp-content-index.mjs`) and indexes Markdown headings, tags, and sections in `@orama/core`. Unpublished workspace drafts and `.mdx` source code evaluation are disabled.
- **Operational Health**: `GET /health/live` (liveness) and `GET /health/ready` (content readiness and OAuth issuer configuration state).
