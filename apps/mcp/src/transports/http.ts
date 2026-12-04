import type { AuthInfo } from "@modelcontextprotocol/sdk/server/auth/types.js"
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js"
import {
  listEnabledScopes,
  MCP_PRODUCT_NAME,
  MCP_PROTOCOL_REVISION,
  MCP_SERVER_NAME,
  MCP_SERVER_VERSION,
  normalizeMcpError,
  type CapabilityRegistry,
  type McpMetricsCollector,
  type McpStructuredLogger,
  type RateLimitStore,
} from "@rabit/mcp-core"
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http"
import type { AccessTokenVerifier } from "../auth/token-verifier"
import type { McpConfig } from "../config"
import { serveLanding } from "../landing/http"
import { createRabitMcpServer } from "../server"
import type { SupabaseMcpBridge } from "../services/supabase-adapter"

type HttpMcpServerOptions = {
  config: McpConfig
  registry: CapabilityRegistry
  logger: McpStructuredLogger
  metrics: McpMetricsCollector
  docsReady: () => boolean
  tokenVerifier: AccessTokenVerifier | null
  rateLimitStore?: RateLimitStore
  audit?: SupabaseMcpBridge["recordSecurityEvent"]
  recordRequestEvent?: SupabaseMcpBridge["recordRequestEvent"]
}

function writeJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): void {
  const json = JSON.stringify(body)
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  })
  res.end(json)
}

async function readBoundedJsonBody(
  req: IncomingMessage,
  maxBytes: number,
): Promise<unknown> {
  const declaredLength = req.headers["content-length"]
  if (declaredLength && Number(declaredLength) > maxBytes) {
    throw Object.assign(new Error("Payload too large"), { status: 413 })
  }

  const chunks: Buffer[] = []
  let received = 0
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    received += buf.length
    if (received > maxBytes) {
      throw Object.assign(new Error("Payload too large"), { status: 413 })
    }
    chunks.push(buf)
  }

  const raw = Buffer.concat(chunks).toString("utf8").trim()
  if (!raw) return undefined
  return JSON.parse(raw)
}

function resolveNetworkKey(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const forwarded = req.headers["x-forwarded-for"]
    if (typeof forwarded === "string" && forwarded.trim()) {
      return forwarded.split(",")[0]!.trim()
    }
  }
  return req.socket.remoteAddress ?? "local"
}

export function createRabitHttpServer(options: HttpMcpServerOptions) {
  if (
    options.config.requireAuth &&
    (!options.config.oauthIssuer || !options.tokenVerifier)
  ) {
    throw new Error(
      "MCP_REQUIRE_AUTH requires an OAuth issuer and access token verifier.",
    )
  }

  const resourceMetadataUrl = `${options.config.publicUrl}/.well-known/oauth-protected-resource`
  const bearerChallenge = `Bearer resource_metadata="${resourceMetadataUrl}"`
  const allowedOrigins = new Set(options.config.allowedOrigins)

  const server = createServer(async (req, res) => {
    const hostHeader = req.headers.host?.toLowerCase()
    if (
      !hostHeader ||
      !options.config.allowedHosts.some(
        (allowed) => allowed.toLowerCase() === hostHeader,
      )
    ) {
      writeJson(res, 421, { error: "Invalid Host header." })
      return
    }

    const url = new URL(req.url ?? "/", `http://${hostHeader}`)
    const challengeToken = options.config.openAiAppsChallengeToken
    if (
      url.pathname === "/.well-known/openai-apps-challenge" &&
      challengeToken &&
      (req.method === "GET" || req.method === "HEAD")
    ) {
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      })
      res.end(req.method === "GET" ? challengeToken : undefined)
      return
    }

    if (
      await serveLanding(
        req,
        res,
        url.pathname,
        options.config,
        options.docsReady,
      )
    ) {
      return
    }

    const originHeader = req.headers.origin
    if (originHeader) {
      if (!allowedOrigins.has(originHeader)) {
        writeJson(res, 403, { error: "Origin not allowed." })
        return
      }
      res.setHeader("Access-Control-Allow-Origin", originHeader)
      res.setHeader("Access-Control-Expose-Headers", "WWW-Authenticate")
      res.setHeader("Vary", "Origin")
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, DELETE, OPTIONS",
      )
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Authorization, Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
      )
    }

    if (req.method === "OPTIONS") {
      res.writeHead(204).end()
      return
    }

    // Operational Health Endpoints
    if (url.pathname === "/health/live" && req.method === "GET") {
      writeJson(res, 200, {
        ok: true,
        service: MCP_SERVER_NAME,
        version: MCP_SERVER_VERSION,
      })
      return
    }

    if (url.pathname === "/health/ready" && req.method === "GET") {
      const docsOk = options.docsReady()
      writeJson(res, docsOk ? 200 : 503, {
        ok: docsOk,
        service: MCP_SERVER_NAME,
        version: MCP_SERVER_VERSION,
        protocolVersion: MCP_PROTOCOL_REVISION,
        checks: {
          documentation: docsOk ? "ready" : "unavailable",
          oauth: options.config.oauthIssuer ? "configured" : "unconfigured",
        },
      })
      return
    }

    // RFC 9728 OAuth 2.1 Protected Resource Metadata
    if (
      (url.pathname === "/.well-known/oauth-protected-resource" ||
        url.pathname === "/.well-known/oauth-protected-resource/mcp") &&
      req.method === "GET"
    ) {
      writeJson(res, 200, {
        resource: options.config.resourceUrl,
        resource_name: MCP_PRODUCT_NAME,
        authorization_servers: options.config.oauthIssuer
          ? [options.config.oauthIssuer]
          : [],
        // Supabase Auth OAuth 2.1 only accepts standard OIDC scopes at /oauth/authorize;
        // Rabit's fine-grained scopes are granted via /oauth/consent and stored in mcp_grants.
        scopes_supported: ["openid", "profile", "email"],
        rabit_scopes_supported: listEnabledScopes().map((s) => s.id),
        bearer_methods_supported: ["header"],
        resource_documentation: `${options.config.appUrl}/docs`,
      })
      return
    }

    // OAuth Authorization Server discovery helper
    if (
      url.pathname === "/.well-known/oauth-authorization-server" &&
      req.method === "GET"
    ) {
      if (!options.config.oauthIssuer) {
        writeJson(res, 404, {
          error: "Authorization server is not configured.",
        })
        return
      }
      try {
        const issuer = new URL(options.config.oauthIssuer)
        const issuerPath = issuer.pathname.replace(/\/$/, "")
        const discoveryUrl = new URL(
          `/.well-known/oauth-authorization-server${issuerPath}`,
          issuer,
        )
        const upstream = await fetch(discoveryUrl, {
          signal: AbortSignal.timeout(5000),
        })
        const data = (await upstream.json()) as Record<string, unknown>
        writeJson(res, upstream.status, {
          ...data,
          scopes_supported: Array.isArray(data.scopes_supported)
            ? data.scopes_supported
            : ["openid", "profile", "email"],
          rabit_scopes_supported: listEnabledScopes().map((s) => s.id),
        })
      } catch {
        writeJson(res, 502, {
          error: "Unable to resolve upstream authorization server metadata.",
        })
      }
      return
    }

    if (url.pathname !== "/mcp") {
      writeJson(res, 404, { error: "Not found" })
      return
    }

    if (
      req.method !== "POST" &&
      req.method !== "GET" &&
      req.method !== "DELETE"
    ) {
      writeJson(
        res,
        405,
        { error: "Method not allowed" },
        { Allow: "GET, POST, DELETE, OPTIONS" },
      )
      return
    }

    const authHeader = req.headers.authorization
    if (options.config.requireAuth && authHeader === undefined) {
      writeJson(
        res,
        401,
        { error: "OAuth authorization is required for this MCP endpoint." },
        { "WWW-Authenticate": bearerChallenge },
      )
      return
    }

    if (req.method === "POST") {
      const contentType = req.headers["content-type"]?.toLowerCase() ?? ""
      if (!contentType.includes("application/json")) {
        writeJson(res, 415, { error: "Content-Type must be application/json." })
        return
      }
    }

    // Verify each supplied token before passing the authenticated principal to MCP.
    let authInfo: AuthInfo | undefined
    if (authHeader !== undefined) {
      const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim())
      if (!match || !options.tokenVerifier) {
        options.metrics.recordAuthFailure()
        writeJson(
          res,
          401,
          { error: "Invalid authorization header." },
          {
            "WWW-Authenticate": `Bearer error="invalid_token", resource_metadata="${resourceMetadataUrl}"`,
          },
        )
        return
      }

      try {
        const principal = await options.tokenVerifier.verifyBearer(match[1]!)
        authInfo = {
          token: "[REDACTED]",
          clientId: principal.clientId ?? "unknown",
          scopes: [...principal.scopes],
          expiresAt: principal.expiresAt,
          extra: {
            userId: principal.userId,
            grantId: principal.grantId,
          },
        }
      } catch (err) {
        options.metrics.recordAuthFailure()
        const normalized = normalizeMcpError(err, "auth")
        writeJson(
          res,
          normalized.status,
          { error: normalized.message },
          {
            "WWW-Authenticate": `Bearer error="invalid_token", resource_metadata="${resourceMetadataUrl}"`,
          },
        )
        return
      }
    }

    let parsedBody: unknown
    if (req.method === "POST") {
      try {
        parsedBody = await readBoundedJsonBody(
          req,
          options.config.maxRequestBytes,
        )
      } catch (err) {
        const status =
          typeof err === "object" && err !== null && "status" in err
            ? Number((err as { status: number }).status)
            : 400
        writeJson(res, status, {
          error:
            status === 413
              ? "Request payload exceeds limit."
              : "Malformed JSON request body.",
        })
        return
      }
    }

    // Stateless HTTP transport: create isolated server + transport per request so
    // concurrent authenticated principals never share mutable state.
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    })
    const mcpServer = createRabitMcpServer({
      transport: "http",
      config: options.config,
      registry: options.registry,
      logger: options.logger,
      metrics: options.metrics,
      rateLimitStore: options.rateLimitStore,
      audit: options.audit,
      recordRequestEvent: options.recordRequestEvent,
      defaultNetworkKey: resolveNetworkKey(req, options.config.trustProxy),
    })

    const requestWithAuth = req as IncomingMessage & { auth?: AuthInfo }
    requestWithAuth.auth = authInfo

    res.on("close", () => {
      void transport.close()
      void mcpServer.close()
    })

    try {
      await mcpServer.connect(transport)
      await transport.handleRequest(requestWithAuth, res, parsedBody)
    } catch (error) {
      options.logger.log("error", "http transport failure", {
        error: error instanceof Error ? error.message : String(error),
      })
      if (!res.headersSent) {
        writeJson(res, 500, { error: "Internal server error" })
      }
    }
  })

  return server
}
