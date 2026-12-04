import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import {
  assertMatchingIdempotencyDigest,
  buildDocsManifestFromDirectory,
  CapabilityRegistry,
  computeCanonicalInputDigest,
  DocumentationService,
  evaluateCapabilityPolicy,
  listEnabledScopes,
  McpMetricsCollector,
  McpPolicyError,
  McpStructuredLogger,
  MemoryRateLimiter,
  normalizeDocSlug,
  normalizeMcpError,
  plannedCapabilitiesManifest,
  redactLogPayload,
  registerAccountCapabilities,
  registerDocumentationCapabilities,
  type AccountDataAdapter,
} from "@rabit/mcp-core"
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose"
import { existsSync } from "node:fs"
import path from "node:path"
import { performance } from "node:perf_hooks"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { createSupabaseJwtVerifier } from "../src/auth/token-verifier"
import { parseMcpConfig } from "../src/config"
import { createRabitHttpServer } from "../src/transports/http"

const docsDir = path.resolve(process.cwd(), "../web/content/docs")

describe("Rabit MCP Core Unit & Security Policy Tests", () => {
  it("validates configuration and fails clearly when production OAuth issuer is missing", () => {
    const devConfig = parseMcpConfig({ NODE_ENV: "development" })
    expect(devConfig.host).toBe("127.0.0.1")
    expect(devConfig.port).toBe(3100)
    expect(devConfig.maxRequestBytes).toBe(1_048_576)
    expect(devConfig.requireAuth).toBe(false)

    expect(() => parseMcpConfig({ NODE_ENV: "production" })).toThrow(
      /MCP_OAUTH_ISSUER/,
    )
  })

  it("enforces registry uniqueness, disabled scopes, and unavailable capability hiding", () => {
    const registry = new CapabilityRegistry()
    const docs = new DocumentationService(
      buildDocsManifestFromDirectory(docsDir),
    )
    registerDocumentationCapabilities(registry, docs)

    expect(() => registerDocumentationCapabilities(registry, docs)).toThrow(
      /Duplicate MCP tool/,
    )

    expect(() =>
      registry.registerTool({
        name: "future_disabled_scope",
        title: "Disabled",
        description: "Disabled",
        domain: "practice",
        policy: {
          visibility: "authenticated",
          scopes: ["practice:read"],
          operation: "read",
        },
        annotations: { readOnlyHint: true },
        inputSchema: {} as never,
        outputSchema: {} as never,
        handler: async () => ({}) as never,
      }),
    ).toThrow(/disabled scope/)

    const names = registry.getTools(true).map((t) => t.name)
    expect(names).toContain("search_docs")
    expect(names).toContain("get_prerequisites")
    expect(names).toContain("get_complexity")
    expect(
      plannedCapabilitiesManifest.some(
        (entry) => entry.name === "get_prerequisites" && entry.implemented,
      ),
    ).toBe(true)
    expect(listEnabledScopes().map((s) => s.id)).toEqual([
      "docs:read",
      "profile:read",
      "themes:read",
      "themes:write",
      "themes:apply",
      "themes:delete",
      "appearance:read",
      "appearance:write",
      "fonts:read",
      "fonts:write",
      "learning:read",
      "learning:write",
      "workspace:read",
      "workspace:write",
    ])
  })

  it("blocks path traversal slugs and normalizes errors safely", () => {
    expect(normalizeDocSlug("../secret")).toBeNull()
    expect(normalizeDocSlug("authoring\\syntax")).toBeNull()
    expect(normalizeDocSlug("/docs/getting-started/reading")).toBe(
      "getting-started/reading",
    )

    const authErr = normalizeMcpError(
      new McpPolicyError("FORBIDDEN", "Missing scope", 403),
      "req-123",
    )
    expect(authErr.status).toBe(403)
    expect(authErr.message).toContain("req-123")

    const abortErr = Object.assign(new Error("aborted"), { name: "AbortError" })
    expect(normalizeMcpError(abortErr, "req-abort").code).toBe("CANCELLED")
  })

  it("redacts sensitive headers, tokens, secrets, and private notes in structured logs", () => {
    const lines: string[] = []
    const logger = new McpStructuredLogger("rabit-mcp-test", "debug", (line) =>
      lines.push(line),
    )

    logger.log("info", "test log", {
      authorization: "Bearer super-secret-jwt",
      access_token: "tok-123",
      refreshToken: "ref-123",
      supabaseSecretKey: "sb_secret_abc",
      privateNoteContent: "secret user note",
      capability: "search_docs",
    })

    const parsed = JSON.parse(lines[0]!) as Record<string, unknown>
    expect(parsed.authorization).toBe("[REDACTED]")
    expect(parsed.access_token).toBe("[REDACTED]")
    expect(parsed.refreshToken).toBe("[REDACTED]")
    expect(parsed.supabaseSecretKey).toBe("[REDACTED]")
    expect(parsed.privateNoteContent).toBe("[REDACTED]")
    expect(parsed.capability).toBe("search_docs")

    const directRedacted = redactLogPayload("Bearer abc.def.ghi")
    expect(directRedacted).toBe("[REDACTED]")
  })

  it("enforces rate limits, cross-owner denial, and idempotency digest conflicts", () => {
    const limiter = new MemoryRateLimiter()
    for (let i = 0; i < 60; i += 1) {
      expect(limiter.check("pub:search_docs:ip1", 60, 60).allowed).toBe(true)
    }
    const blocked = limiter.check("pub:search_docs:ip1", 60, 60)
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1)

    expect(() =>
      evaluateCapabilityPolicy(
        {
          authenticated: true,
          userId: "user-a",
          clientId: "client-1",
          scopes: ["profile:read"],
        },
        {
          visibility: "authenticated",
          scopes: ["profile:read"],
          operation: "read",
        },
        "user-b",
      ),
    ).toThrow(/Cross-account resource access/)

    const d1 = computeCanonicalInputDigest({ a: 1, b: 2 })
    expect(d1).toBe(computeCanonicalInputDigest({ b: 2, a: 1 }))
    expect(() => assertMatchingIdempotencyDigest(d1, { a: 1, b: 3 })).toThrow(
      /Idempotency key cannot be reused/,
    )
  })
})

describe("Streamable HTTP, OAuth JWKS AuthZ, Documentation Tools & Performance", () => {
  const userA = "11111111-1111-4111-8111-111111111111"
  const userB = "22222222-2222-4222-8222-222222222222"
  const issuer = "https://auth.rabit.test/auth/v1"

  let privateKey: CryptoKey
  let localJwks: ReturnType<typeof createLocalJWKSet>
  let serverOptions: Parameters<typeof createRabitHttpServer>[0]
  let httpServer: ReturnType<typeof createRabitHttpServer>
  let baseUrl = ""
  const auditEvents: {
    eventType: string
    outcome: string
    userId?: string | null
  }[] = []

  const revokedGrants = new Set<string>()
  const grantScopesByUser = new Map<string, string[]>([
    [`${userA}:client-a`, ["docs:read", "profile:read", "themes:read"]],
    [`${userA}:client-docs-only`, ["docs:read"]],
    [`${userB}:client-b`, ["docs:read", "profile:read"]],
  ])

  async function signJwt(options: {
    sub?: string
    clientId?: string
    iss?: string
    aud?: string
    expSeconds?: number
    nonce?: string
  }): Promise<string> {
    const jwt = new SignJWT({
      ...(options.clientId ? { client_id: options.clientId } : {}),
      ...(options.nonce ? { nonce: options.nonce } : {}),
    })
      .setProtectedHeader({ alg: "EdDSA" })
      .setIssuer(options.iss ?? issuer)
      .setAudience(options.aud ?? "authenticated")
      .setExpirationTime(
        Math.floor(Date.now() / 1000) + (options.expSeconds ?? 300),
      )
    if (options.sub) jwt.setSubject(options.sub)
    return jwt.sign(privateKey)
  }

  beforeAll(async () => {
    const pair = await generateKeyPair("EdDSA")
    privateKey = pair.privateKey
    const jwk = await exportJWK(pair.publicKey)
    localJwks = createLocalJWKSet({ keys: [{ ...jwk, kid: "test-key" }] })

    const manifest = buildDocsManifestFromDirectory(
      docsDir,
      "http://localhost:3000",
    )
    const docs = new DocumentationService(manifest)
    const registry = new CapabilityRegistry()
    registerDocumentationCapabilities(registry, docs)

    const accountAdapter: AccountDataAdapter = {
      isConfigured: () => true,
      getProfile: async (uid) => ({
        username: uid === userA ? "alice_dev" : "bob_dev",
        displayName: uid === userA ? "Alice Dev" : "Bob Dev",
        bio: "Systems learner",
        experience: "intermediate",
        avatarPublicId:
          uid === userA
            ? "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
            : "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        avatarVersion: 1,
      }),
    }
    registerAccountCapabilities(registry, accountAdapter)

    const config = parseMcpConfig({
      NODE_ENV: "test",
      MCP_PORT: 3199,
      MCP_OAUTH_ISSUER: issuer,
      MCP_ALLOWED_ORIGINS: "https://allowed.rabit.test",
      MCP_OPENAI_APPS_CHALLENGE_TOKEN: "rabit-test-challenge",
    })

    const tokenVerifier = createSupabaseJwtVerifier({
      issuer,
      audience: "authenticated",
      getVerificationKeySet: localJwks,
      lookupGrant: async (uid, cid) => {
        const key = `${uid}:${cid}`
        if (revokedGrants.has(key)) {
          return {
            grantId: "revoked-grant",
            scopes: [],
            revokedAt: new Date().toISOString(),
          }
        }
        const scopes = grantScopesByUser.get(key)
        return scopes
          ? { grantId: `grant-${key}`, scopes, revokedAt: null }
          : null
      },
    })

    serverOptions = {
      config,
      registry,
      logger: new McpStructuredLogger("rabit-mcp-test", "error", () => {}),
      metrics: new McpMetricsCollector(),
      docsReady: () => docs.isAvailable(),
      tokenVerifier,
      audit: async (evt) => {
        auditEvents.push({
          eventType: evt.eventType,
          outcome: evt.outcome,
          userId: evt.userId,
        })
      },
    }
    httpServer = createRabitHttpServer(serverOptions)

    await new Promise<void>((resolve) => {
      httpServer.listen(0, "127.0.0.1", () => {
        const addr = httpServer.address()
        const port = typeof addr === "object" && addr ? addr.port : 3199
        baseUrl = `http://127.0.0.1:${port}`
        config.allowedHosts = [`127.0.0.1:${port}`, `localhost:${port}`]
        resolve()
      })
    })
  })

  afterAll(async () => {
    httpServer.closeAllConnections?.()
    await new Promise<void>((resolve) => httpServer.close(() => resolve()))
  })

  it("serves the landing page and its bundled galaxy assets", async () => {
    const page = await fetch(baseUrl)
    expect(page.status).toBe(200)
    expect(page.headers.get("content-type")).toContain("text/html")
    expect(await page.text()).toContain("Connect a client")

    const [styles, galaxy, favicon] = await Promise.all([
      fetch(`${baseUrl}/landing.css`),
      fetch(`${baseUrl}/galaxy.js`),
      fetch(`${baseUrl}/rabit.svg`, { method: "HEAD" }),
    ])
    expect(styles.headers.get("content-type")).toContain("text/css")
    expect(await styles.text()).toContain("prefers-reduced-motion")
    expect(galaxy.headers.get("content-type")).toContain("javascript")
    expect(await galaxy.text()).toContain("uPixelRatio")
    expect(favicon.headers.get("content-type")).toBe("image/svg+xml")
  })

  it("returns the configured OpenAI domain challenge as plain text", async () => {
    const url = `${baseUrl}/.well-known/openai-apps-challenge`
    const response = await fetch(url)
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe(
      "text/plain; charset=utf-8",
    )
    expect(response.headers.get("cache-control")).toBe("no-store")
    expect(await response.text()).toBe("rabit-test-challenge")

    const head = await fetch(url, { method: "HEAD" })
    expect(head.status).toBe(200)
    expect(await head.text()).toBe("")

    const post = await fetch(url, { method: "POST" })
    expect(post.status).toBe(404)
  })

  it("serves health, RFC 9728 metadata, and blocks disallowed Host, Origin, and oversized bodies", async () => {
    const live = await fetch(`${baseUrl}/health/live`)
    expect(live.status).toBe(200)
    expect(await live.json()).toMatchObject({
      ok: true,
      service: "rabit",
      version: "1.0.0",
    })

    const ready = await fetch(`${baseUrl}/health/ready`)
    expect(ready.status).toBe(200)

    const prm = await fetch(`${baseUrl}/.well-known/oauth-protected-resource`)
    expect(prm.status).toBe(200)
    const prmJson = (await prm.json()) as {
      authorization_servers: string[]
      scopes_supported: string[]
      rabit_scopes_supported: string[]
    }
    expect(prmJson.authorization_servers).toEqual([issuer])
    expect(prmJson.scopes_supported).toEqual(["openid", "profile", "email"])
    expect(prmJson.rabit_scopes_supported).toEqual([
      "docs:read",
      "profile:read",
      "themes:read",
      "themes:write",
      "themes:apply",
      "themes:delete",
      "appearance:read",
      "appearance:write",
      "fonts:read",
      "fonts:write",
      "learning:read",
      "learning:write",
      "workspace:read",
      "workspace:write",
    ])

    const badOrigin = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: {
        Origin: "https://evil.example",
        "Content-Type": "application/json",
      },
      body: "{}",
    })
    expect(badOrigin.status).toBe(403)

    const oversized = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/list",
        params: { padding: "x".repeat(1_050_000) },
      }),
    })
    expect(oversized.status).toBe(413)
  })

  it("uses the issuer path when requesting authorization server metadata", async () => {
    const fetchFromServer = globalThis.fetch
    const upstream = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        issuer,
        authorization_endpoint: `${issuer}/oauth/authorize`,
      }),
    )
    try {
      const response = await fetchFromServer(
        `${baseUrl}/.well-known/oauth-authorization-server`,
      )
      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({ issuer })
      expect(upstream).toHaveBeenCalledWith(
        new URL(
          "https://auth.rabit.test/.well-known/oauth-authorization-server/auth/v1",
        ),
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      )
    } finally {
      upstream.mockRestore()
    }
  })

  it("requires OAuth for MCP requests when enabled and accepts a valid signed-in client", async () => {
    const publicUrl = "https://mcp.rabit.test"
    const origin = "https://allowed.rabit.test"
    const config = parseMcpConfig({
      NODE_ENV: "test",
      MCP_PUBLIC_URL: publicUrl,
      MCP_OAUTH_ISSUER: issuer,
      MCP_ALLOWED_ORIGINS: origin,
      MCP_REQUIRE_AUTH: "true",
    })
    const options = { ...serverOptions, config }
    expect(() =>
      createRabitHttpServer({ ...options, tokenVerifier: null }),
    ).toThrow(/MCP_REQUIRE_AUTH/)

    const server = createRabitHttpServer(options)
    const strictBaseUrl = await new Promise<string>((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const address = server.address() as { port: number }
        const host = `127.0.0.1:${address.port}`
        config.allowedHosts = [host]
        resolve(`http://${host}`)
      })
    })
    const mcpUrl = `${strictBaseUrl}/mcp`
    const metadataPath = "/.well-known/oauth-protected-resource"
    const client = new Client({ name: "strict-http-test", version: "1.0.0" })

    try {
      for (const method of ["POST", "GET", "DELETE"]) {
        const challenged = await fetch(mcpUrl, {
          method,
          headers: { Origin: origin, "Content-Type": "application/json" },
          body:
            method === "POST"
              ? JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" })
              : undefined,
        })
        expect(challenged.status).toBe(401)
        expect(challenged.headers.get("www-authenticate")).toBe(
          `Bearer resource_metadata="${publicUrl}${metadataPath}"`,
        )
        expect(challenged.headers.get("access-control-expose-headers")).toBe(
          "WWW-Authenticate",
        )
      }

      const preflight = await fetch(mcpUrl, { method: "OPTIONS" })
      expect(preflight.status).toBe(204)
      const metadata = await fetch(`${strictBaseUrl}${metadataPath}`)
      expect(metadata.status).toBe(200)
      expect(await metadata.json()).toMatchObject({
        authorization_servers: [issuer],
      })
      expect((await fetch(`${strictBaseUrl}/health/ready`)).status).toBe(200)
      expect((await fetch(strictBaseUrl)).status).toBe(200)

      const token = await signJwt({ sub: userA, clientId: "client-a" })
      await client.connect(
        new StreamableHTTPClientTransport(new URL(mcpUrl), {
          requestInit: { headers: { Authorization: `Bearer ${token}` } },
        }),
      )
      expect(
        (await client.listTools()).tools.map((tool) => tool.name),
      ).toContain("search_docs")
      const profile = await client.callTool({
        name: "get_profile",
        arguments: {},
      })
      expect(profile.structuredContent).toMatchObject({ username: "alice_dev" })
    } finally {
      await client.close()
      server.closeAllConnections()
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })

  it("discovers and invokes real documentation tools, resources, and prompts over Streamable HTTP", async () => {
    const client = new Client({ name: "test-http-client", version: "1.0.0" })
    const transport = new StreamableHTTPClientTransport(
      new URL(`${baseUrl}/mcp`),
    )

    await client.connect(transport)

    const { tools } = await client.listTools()
    const toolNames = tools.map((t) => t.name)
    expect(toolNames).toContain("search_docs")
    expect(toolNames).toContain("get_article")
    expect(toolNames).toContain("list_subjects")
    expect(toolNames).toContain("get_code_examples")
    expect(toolNames).toContain("get_diagram")
    expect(toolNames).toContain("get_prerequisites")
    expect(toolNames).toContain("get_complexity")

    const prereqRes = await client.callTool({
      name: "get_prerequisites",
      arguments: { articleId: "cs.algorithms.searching.binary-search" },
    })
    const prereqData = prereqRes.structuredContent as {
      id: string
      prerequisites: { id: string; title: string }[]
    }
    expect(prereqData.id).toBe("cs.algorithms.searching.binary-search")
    expect(prereqData.prerequisites.map((p) => p.id)).toContain(
      "cs.data-structures.arrays.introduction",
    )

    const complexityRes = await client.callTool({
      name: "get_complexity",
      arguments: { articleId: "cs.algorithms.searching.binary-search" },
    })
    const complexityData = complexityRes.structuredContent as {
      complexity: { worst: string; space: string } | null
    }
    expect(complexityData.complexity?.worst).toBe("O(log n)")
    expect(complexityData.complexity?.space).toBe("O(1)")

    const conceptResource = await client.readResource({
      uri: "rabit://concepts/cs.algorithms.searching.binary-search",
    })
    const conceptText =
      conceptResource.contents[0] && "text" in conceptResource.contents[0]
        ? conceptResource.contents[0].text
        : ""
    expect(conceptText).toContain("Binary Search")

    // Draft article must NEVER be exposed through search, article lookup, or concept resources
    const draftSearch = await client.callTool({
      name: "search_docs",
      arguments: { query: "Top-Down Memoization", limit: 5 },
    })
    const draftHits = (
      draftSearch.structuredContent as { results: { articleId: string }[] }
    ).results
    expect(draftHits.some((r) => r.articleId.includes("memoization"))).toBe(
      false,
    )

    const draftArticleRes = await client.callTool({
      name: "get_article",
      arguments: { articleId: "cs.algorithms.dp.memoization" },
    })
    expect(draftArticleRes.isError).toBe(true)

    await expect(
      client.readResource({
        uri: "rabit://concepts/cs.algorithms.dp.memoization",
      }),
    ).rejects.toThrow()

    const searchRes = await client.callTool({
      name: "search_docs",
      arguments: { query: "mermaid", limit: 5 },
    })
    const searchData = searchRes.structuredContent as {
      results: { articleId: string; title: string }[]
    }
    expect(searchData.results[0]?.articleId).toBe(
      "authoring/syntax/code-and-diagrams",
    )

    const articleRes = await client.callTool({
      name: "get_article",
      arguments: {
        articleId: "authoring/syntax/code-and-diagrams",
        section: "Mermaid diagrams",
      },
    })
    const articleData = articleRes.structuredContent as {
      content: string
      truncated: boolean
    }
    expect(articleData.content).toContain("flowchart LR")
    expect(articleData.truncated).toBe(false)

    const traversalRes = await client.callTool({
      name: "get_article",
      arguments: { articleId: "../../../package.json" },
    })
    expect(traversalRes.isError).toBe(true)

    const diagramRes = await client.callTool({
      name: "get_diagram",
      arguments: { articleId: "authoring/syntax/code-and-diagrams" },
    })
    expect(
      (diagramRes.structuredContent as { diagrams: unknown[] }).diagrams.length,
    ).toBeGreaterThanOrEqual(1)

    const resourceRead = await client.readResource({
      uri: "rabit://docs/getting-started/reading",
    })
    const firstContent = resourceRead.contents[0]
    expect(
      firstContent && "text" in firstContent ? firstContent.text : "",
    ).toContain("Reading preferences")

    const promptRes = await client.getPrompt({
      name: "explain_concept",
      arguments: { topic: "Mermaid", level: "beginner" },
    })
    const firstPromptContent = promptRes.messages[0]?.content
    expect(
      firstPromptContent?.type === "text" ? firstPromptContent.text : "",
    ).toContain("beginner")

    await client.close()
  })

  it("enforces Bearer JWT validation, scope denials, revocation, and user isolation", async () => {
    // 1. Invalid token -> 401 with WWW-Authenticate RFC 9728 metadata header
    const badAuth = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: {
        Authorization: "Bearer not-a-jwt",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    })
    expect(badAuth.status).toBe(401)
    expect(badAuth.headers.get("www-authenticate")).toContain(
      "resource_metadata=",
    )

    // 2. Expired token -> 401
    const expiredJwt = await signJwt({
      sub: userA,
      clientId: "client-a",
      expSeconds: -60,
    })
    const expiredRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${expiredJwt}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    })
    expect(expiredRes.status).toBe(401)

    // 3. ID token without client_id -> 401
    const idToken = await signJwt({
      sub: userA,
      nonce: "oidc-nonce-only",
    })
    const idTokenRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    })
    expect(idTokenRes.status).toBe(401)

    // 4. Token with only docs:read calling get_profile -> forbidden + audit event
    const limitedJwt = await signJwt({
      sub: userA,
      clientId: "client-docs-only",
    })
    const limitedClient = new Client({ name: "limited", version: "1.0.0" })
    await limitedClient.connect(
      new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
        requestInit: {
          headers: { Authorization: `Bearer ${limitedJwt}` },
        },
      }),
    )
    const deniedProfile = await limitedClient.callTool({
      name: "get_profile",
      arguments: {},
    })
    expect(deniedProfile.isError).toBe(true)
    expect(auditEvents.some((e) => e.eventType === "mcp.scope.denied")).toBe(
      true,
    )
    await limitedClient.close()

    // 5. User A vs User B isolation & revocation
    const jwtA = await signJwt({ sub: userA, clientId: "client-a" })
    const clientA = new Client({ name: "client-a", version: "1.0.0" })
    await clientA.connect(
      new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
        requestInit: { headers: { Authorization: `Bearer ${jwtA}` } },
      }),
    )
    const profileA = await clientA.callTool({
      name: "get_profile",
      arguments: {},
    })
    expect((profileA.structuredContent as { username: string }).username).toBe(
      "alice_dev",
    )

    // Revoking client-a grant blocks subsequent requests immediately
    revokedGrants.add(`${userA}:client-a`)
    await expect(
      clientA.callTool({ name: "get_profile", arguments: {} }),
    ).rejects.toThrow()
    await clientA.close()
  })

  it("measures Streamable HTTP latency across 20 concurrent calls cleanly", async () => {
    const start = performance.now()
    const client = new Client({ name: "bench-client", version: "1.0.0" })
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`)),
    )

    const durations: number[] = []
    await Promise.all(
      Array.from({ length: 20 }, async (_, idx) => {
        const t0 = performance.now()
        const res = await client.callTool({
          name: idx % 2 === 0 ? "search_docs" : "list_subjects",
          arguments: idx % 2 === 0 ? { query: "reading" } : {},
        })
        expect(res.isError).not.toBe(true)
        durations.push(performance.now() - t0)
      }),
    )
    const totalMs = performance.now() - start
    durations.sort((a, b) => a - b)
    const p50 = durations[Math.floor(durations.length * 0.5)]!
    const p95 = durations[Math.floor(durations.length * 0.95)]!
    console.info(
      `[bench:streamable-http] calls=20 p50=${p50.toFixed(2)}ms p95=${p95.toFixed(2)}ms total=${totalMs.toFixed(2)}ms`,
    )
    expect(p95).toBeLessThan(500)
    expect(totalMs).toBeLessThan(2000)
    await client.close()
  })

  it("runs end-to-end STDIO JSON-RPC framing cleanly against built binary when present", async () => {
    const distEntry = path.resolve(process.cwd(), "dist/index.js")
    if (!existsSync(distEntry)) return

    const client = new Client({ name: "stdio-test-client", version: "1.0.0" })
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [distEntry, "--transport=stdio"],
      stderr: "pipe",
    })

    await client.connect(transport)
    const { tools } = await client.listTools()
    expect(tools.some((t) => t.name === "list_subjects")).toBe(true)

    const res = await client.callTool({
      name: "list_subjects",
      arguments: {},
    })
    expect(res.isError).not.toBe(true)
    const payload = res.structuredContent as { subjects: { id: string }[] }
    expect(payload.subjects.map((s) => s.id)).toContain("getting-started")

    await client.close()
  })
})
