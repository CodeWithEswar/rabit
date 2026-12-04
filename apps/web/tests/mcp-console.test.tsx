// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, fireEvent, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  usePathname: () => "/settings/mcp",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}))
import {
  buildDocsManifestFromDirectory,
  CapabilityRegistry,
  createDiscoveryLearningAdapter,
  createDiscoveryThemeAdapter,
  createDiscoveryWorkspaceAdapter,
  DocumentationService,
  getServerInformation,
  listSupportedScopes,
  mcpClientCatalog,
  registerAccountCapabilities,
  registerAlgorithmCapabilities,
  registerAptitudeCapabilities,
  registerDocumentationCapabilities,
  registerLearningCapabilities,
  registerThemeCapabilities,
  registerWorkspaceCapabilities,
} from "@rabit/mcp-core"
import { csv } from "@rabit/foundation/browser"
import path from "node:path"
import {
  buildClientConfigSnippets,
  detectClientIconKey,
  formatMcpTimestamp,
  groupScopesByDomain,
  mcpKeys,
} from "@/features/mcp/contracts"
import { JsonInspector } from "@/features/mcp/components/json-inspector"
import {
  SchemaForm,
  validateSchemaValue,
} from "@/features/mcp/components/schema-form"
import { ResponseViewer } from "@/features/mcp/components/response-viewer"
import { McpOverviewPanel } from "@/features/mcp/components/mcp-overview-panel"
import { ConnectionsListPanel } from "@/features/mcp/components/connections-list-panel"
import { ClientSetupDetailPanel } from "@/features/mcp/components/client-setup-panel"
import { PromptExplorerPanel } from "@/features/mcp/components/explorers"
import { OAuthConsentPanel } from "@/features/identity/components/oauth-consent-panel"

describe("Phase 13 Rabit MCP Console contracts & components", () => {
  it("isolates private query keys per authenticated user identity", () => {
    const keysA = mcpKeys.connections("user-aaa")
    const keysB = mcpKeys.connections("user-bbb")
    expect(keysA).not.toEqual(keysB)
    expect(mcpKeys.activity("user-aaa", { days: 7 })).not.toEqual(
      mcpKeys.activity("user-bbb", { days: 7 }),
    )
    expect(mcpKeys.connectionDetail("user-aaa", "grant-1")).toEqual([
      "mcp",
      "user-aaa",
      "connections",
      "grant-1",
    ])
  })

  it("discovers real capabilities with JSON schemas without counting planned tools", () => {
    const registry = new CapabilityRegistry()
    const manifest = buildDocsManifestFromDirectory(
      path.resolve(process.cwd(), "content/docs"),
      "http://localhost:3000",
    )
    registerDocumentationCapabilities(
      registry,
      new DocumentationService(manifest),
    )
    const info = getServerInformation(registry, "http://127.0.0.1:3100/mcp")

    expect(info.counts.tools).toBe(info.tools.length)
    expect(info.counts.resources + info.counts.resourceTemplates).toBe(
      info.resources.length,
    )
    const searchTool = info.tools.find((t) => t.name === "search_docs")
    expect(searchTool?.inputSchema).toMatchObject({
      type: "object",
      required: ["query"],
    })
    expect(info.tools.some((t) => t.name === "get_prerequisites")).toBe(true)
    expect(info.tools.some((t) => t.name === "save_reading_progress")).toBe(
      false,
    )

    const assertPlainRscTree = (value: unknown) => {
      if (value === null || typeof value !== "object") {
        expect(typeof value).not.toBe("function")
        return
      }
      if (Array.isArray(value)) {
        expect(Object.getPrototypeOf(value)).toBe(Array.prototype)
        for (const item of value) assertPlainRscTree(item)
        return
      }
      expect(Object.getPrototypeOf(value)).toBe(Object.prototype)
      for (const key of Reflect.ownKeys(value)) {
        expect(typeof key).toBe("string")
        expect(key).not.toBe("~standard")
        assertPlainRscTree((value as Record<string, unknown>)[key as string])
      }
    }

    assertPlainRscTree(info.tools)
    assertPlainRscTree(info.resources)
    assertPlainRscTree(info.prompts)

    // Verify full console registry matches all 7 active capability domains
    const fullRegistry = new CapabilityRegistry()
    registerDocumentationCapabilities(
      fullRegistry,
      new DocumentationService(manifest),
    )
    registerAccountCapabilities(fullRegistry, {
      isConfigured: () => true,
      getProfile: async () => null,
    })
    registerThemeCapabilities(fullRegistry, createDiscoveryThemeAdapter())
    registerWorkspaceCapabilities(
      fullRegistry,
      createDiscoveryWorkspaceAdapter(),
      new DocumentationService(manifest),
    )
    registerLearningCapabilities(fullRegistry, createDiscoveryLearningAdapter())
    registerAlgorithmCapabilities(fullRegistry)
    registerAptitudeCapabilities(fullRegistry, createDiscoveryLearningAdapter())
    const fullInfo = getServerInformation(fullRegistry, "http://127.0.0.1:3100/mcp")
    expect(fullInfo.counts.tools).toBe(fullInfo.tools.length)
    expect(fullInfo.tools.some((t) => t.name === "list_aptitude_categories")).toBe(
      true,
    )
    expect(fullInfo.tools.some((t) => t.name === "get_learning_progression")).toBe(
      true,
    )
    expect(fullInfo.counts.tools).toBeGreaterThan(100)
  })

  it("groups shared scopes and never injects credentials into client snippets", () => {
    const groups = groupScopesByDomain(listSupportedScopes())
    expect(groups.some((g) => g.domain === "docs")).toBe(true)
    expect(groups.some((g) => g.domain === "themes")).toBe(true)

    for (const client of mcpClientCatalog) {
      const snippets = buildClientConfigSnippets(
        client.id,
        "https://mcp.rabit.test/mcp",
      )
      const combined = `${snippets.remoteHttpSnippet ?? ""}\n${snippets.stdioSnippet ?? ""}`
      expect(combined).not.toMatch(
        /SUPABASE_SECRET_KEY|sb_secret_|AVATAR_SECRET/i,
      )
    }

    expect(detectClientIconKey("Cursor IDE")).toBe("cursor")
    expect(detectClientIconKey("Claude Desktop")).toBe("claude")
    expect(detectClientIconKey("Custom Agent")).toBe("custom")
    expect(formatMcpTimestamp(null)).toBe("Never")
  })

  it("validates schema inputs and preserves state between Form and JSON mode", () => {
    const schema = {
      type: "object",
      required: ["query"],
      properties: {
        query: { type: "string", minLength: 2, description: "Search term" },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
    }

    expect(validateSchemaValue(schema, {})).toContain("query is required.")
    expect(validateSchemaValue(schema, { query: "a" })[0]).toContain(
      "at least 2",
    )
    expect(
      validateSchemaValue(schema, { query: "bst", limit: 99 })[0],
    ).toContain("<= 20")
    expect(validateSchemaValue(schema, { query: "bst", limit: 5 })).toEqual([])

    const onChange = vi.fn()
    render(
      <SchemaForm
        schema={schema}
        value={{ query: "mermaid", limit: 5 }}
        onChange={onChange}
        onReset={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: "JSON editor" }))
    const editor = screen.getByLabelText(
      "Tool JSON input editor",
    ) as HTMLTextAreaElement
    expect(editor.value).toContain('"mermaid"')
    fireEvent.change(editor, {
      target: { value: '{"query":"graphs","limit":3}' },
    })
    expect(onChange).toHaveBeenCalledWith({ query: "graphs", limit: 3 })
  })

  it("renders bounded JSON trees, filters nodes, and sanitizes untrusted Markdown output", () => {
    render(
      <JsonInspector
        data={{
          user: "alice",
          nested: { count: 42 },
        }}
        defaultExpandedDepth={2}
      />,
    )

    expect(screen.getByText(/alice/)).toBeInTheDocument()
    const filterInput = screen.getByLabelText("Filter JSON tree")
    fireEvent.change(filterInput, { target: { value: "42" } })
    expect(screen.getByText(/42/)).toBeInTheDocument()

    render(
      <ResponseViewer
        state="completed"
        defaultPresentation="markdown"
        errorMessage={null}
        response={{
          requestId: "req-12345678",
          durationMs: 12,
          isError: false,
          kind: "tool",
          target: "get_article",
          byteLength: 120,
          content: [
            {
              type: "text",
              text: "Hello <script>alert(1)</script> [safe](https://rabit.dev)",
            },
          ],
          structuredContent: null,
        }}
      />,
    )

    expect(document.querySelector("script")).toBeNull()
  })

  it("neutralizes CSV formula prefixes on activity export", () => {
    const out = csv([
      ["Client", "Capability"],
      ["=cmd|calc", "+1+1"],
    ])
    expect(out).toContain('"\'=cmd|calc"')
    expect(out).toContain('"\'+1+1"')
  })

  it("renders McpOverviewPanel with framed BevelFrame cards and non-wrapping McpSectionHeader structure", () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <McpOverviewPanel
          userId="user-test"
          initialHealth={{
            status: "unavailable",
            endpoint: "http://127.0.0.1:3100/mcp",
            isLocalDevelopment: true,
            docsReady: null,
            oauthConfigured: null,
            statusCode: null,
            message: "MCP server did not respond to health probe.",
            checkedAt: "2026-12-04T16:18:00.000Z",
          }}
          serverMeta={{
            name: "rabit",
            version: "1.0.0",
            protocolVersion: "2025-11-25",
            authorizationMethod: "OAuth 2.1 (PKCE + RFC 9728)",
            transport: ["streamable-http", "stdio"],
            counts: {
              tools: 93,
              resources: 20,
              resourceTemplates: 6,
              prompts: 23,
              enabledScopes: 14,
            },
          }}
          connections={[
            {
              id: "conn-claude-1",
              clientId: "client-claude-1",
              clientName: "Claude",
              iconKey: "claude",
              authorizationId: "auth-claude-1",
              grantedScopes: [
                "docs:read",
                "themes:read",
                "themes:write",
                "themes:apply",
                "themes:delete",
                "appearance:read",
                "appearance:write",
                "fonts:read",
                "fonts:write",
                "profile:read",
                "learning:read",
                "learning:write",
                "workspace:read",
                "workspace:write",
              ],
              authorizedAt: "2026-12-04T14:00:00.000Z",
              revokedAt: null,
              lastActivityAt: "2026-12-04T14:44:00.000Z",
              requestCount: 5,
              status: "active",
              source: "oauth_provider",
            },
          ]}
          recentActivity={[]}
        />
      </QueryClientProvider>,
    )

    expect(
      screen.getByRole("heading", { level: 1, name: "Rabit MCP Console" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Server status" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Check health" }),
    ).toHaveClass("mcp-responsive-action")
    const connectedCards = container.querySelectorAll(".mcp-connected-app-card")
    expect(connectedCards.length).toBe(1)
    expect(connectedCards[0]?.querySelector(".mcp-client-name")).toHaveTextContent(
      "Claude",
    )
    expect(screen.getByText("Authorized")).toHaveClass(
      "mcp-client-status-badge",
    )
    expect(screen.getByText("docs:read")).toBeInTheDocument()
    expect(screen.getByText("themes:read")).toBeInTheDocument()
    expect(screen.getByText("+12 more")).toBeInTheDocument()
    expect(screen.queryByText("workspace:write")).not.toBeInTheDocument()
    expect(container.querySelectorAll(".mcp-client-card-head").length).toBe(1)
    const framedCards = container.querySelectorAll(
      'section.ui-surface.mcp-section-frame[data-surface="framed"] > .ui-bevel-frame-inner.mcp-section',
    )
    expect(framedCards.length).toBe(5)
    expect(
      container.querySelectorAll(".mcp-section-header-top").length,
    ).toBe(5)
  })

  it("renders ClientSetupDetailPanel with header breadcrumb, centered hero icon aura, and details", () => {
    const cursorGuide = mcpClientCatalog.find((c) => c.id === "cursor")!
    const { container } = render(
      <ClientSetupDetailPanel
        client={cursorGuide}
        authenticated={true}
        endpoint="https://rabit-mcp.vercel.app/mcp"
        isLocalDevelopment={false}
      />,
    )

    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeInTheDocument()
    expect(container.querySelector(".mcp-setup-hero")).toBeInTheDocument()
    expect(container.querySelector(".mcp-setup-hero-aura")).toBeInTheDocument()
    expect(container.querySelector(".mcp-setup-hero-icon")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Cursor" }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/\.cursor\/mcp\.json/).length).toBeGreaterThan(0)
    expect(container.querySelector(".rc-code-title")?.textContent).toBe(
      ".cursor/mcp.json",
    )
    expect(
      screen.getAllByText(/https:\/\/rabit-mcp\.vercel\.app\/mcp/).length,
    ).toBeGreaterThan(0)
  })

  it("renders searchable Combobox controls for required tool and prompt catalog fields", () => {
    const originalResizeObserver = globalThis.ResizeObserver
    const originalScrollIntoView = Element.prototype.scrollIntoView
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as typeof ResizeObserver
    Element.prototype.scrollIntoView = () => {}

    try {
      const catalog = {
        byField: {
          articleId: [
            {
              value: "getting-started/reading",
              label: "Reading Guide",
              description: "getting-started · getting-started/reading",
            },
            {
              value: "algorithms/binary-search",
              label: "Binary Search",
              description: "algorithms · algorithms/binary-search",
            },
          ],
          algorithm: [
            {
              value: "Merge sort",
              label: "Merge sort",
              description: "sorting · Intermediate",
            },
            {
              value: "Quicksort",
              label: "Quicksort",
              description: "sorting · Intermediate",
            },
          ],
        },
        defaultPromptArgs: {
          teach_algorithm: { algorithm: "Merge sort" },
        },
      }

      const onSchemaChange = vi.fn()
      render(
        <SchemaForm
          schema={{
            type: "object",
            required: ["articleId"],
            properties: {
              articleId: {
                type: "string",
                description: "Target article ID",
              },
            },
          }}
          value={{}}
          catalog={catalog}
          toolName="get_article"
          onChange={onSchemaChange}
          onReset={vi.fn()}
        />,
      )

      const schemaTrigger = screen.getByRole("button", {
        name: "articleId",
      })
      fireEvent.click(schemaTrigger)
      const searchInput = screen.getByPlaceholderText(
        "Search articleId or enter custom…",
      )
      fireEvent.change(searchInput, { target: { value: "Binary" } })
      fireEvent.click(screen.getByText("Binary Search"))
      expect(onSchemaChange).toHaveBeenCalledWith({
        articleId: "algorithms/binary-search",
      })

      render(
        <PromptExplorerPanel
          prompts={[
            {
              name: "teach_algorithm",
              title: "Teach Algorithm Step by Step",
              description: "Step-by-step teaching template.",
              visibility: "public",
              scopes: ["docs:read"],
              arguments: [{ name: "algorithm", required: true }],
            },
          ]}
          catalog={catalog}
        />,
      )

      const promptTrigger = screen.getByRole("button", {
        name: /algorithm: Merge sort/i,
      })
      fireEvent.click(promptTrigger)
      const promptSearch = screen.getByPlaceholderText(
        "Search algorithm or enter custom…",
      )
      fireEvent.change(promptSearch, { target: { value: "Heap sort" } })
      expect(screen.getByText(/Custom value/)).toBeInTheDocument()
    } finally {
      globalThis.ResizeObserver = originalResizeObserver
      Element.prototype.scrollIntoView = originalScrollIntoView
    }
  })

  it("renders JSON tool responses cleanly in Rendered tab without nesting <div> inside <p>", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const { container } = render(
        <ResponseViewer
          state="completed"
          defaultPresentation="markdown"
          errorMessage={null}
          response={{
            requestId: "req-json-1",
            durationMs: 14,
            isError: false,
            kind: "tool",
            target: "search_docs",
            byteLength: 88,
            content: [
              {
                type: "text",
                text: '{"query":"mermaid","excerpt":"Inline math $$a+b$$"}',
              },
            ],
            structuredContent: {
              query: "mermaid",
            },
          }}
        />,
      )

      expect(container.querySelector("p div")).toBeNull()
      expect(container.querySelector(".rc-code-title")?.textContent).toBe(
        "search_docs.json",
      )
      expect(errorSpy).not.toHaveBeenCalled()
    } finally {
      errorSpy.mockRestore()
    }
  })

  it("renders OAuthConsentPanel with paired client/Rabit icons and collapsible domain folders", () => {
    render(
      <OAuthConsentPanel
        authorizationId="auth-req-1"
        client={{
          id: "client-claude-1",
          name: "Claude",
          redirectHost: "https://claude.ai",
          requestedScopes: ["openid", "profile", "email"],
        }}
        factors={[]}
        displayName="Eswar Chinthakayala"
        username="sriram123"
        avatarSeed={null}
        avatarVersion={1}
        initialError={null}
      />,
    )

    expect(
      screen.getByRole("heading", { level: 1, name: "Claude wants to access Rabit" }),
    ).toBeInTheDocument()
    expect(screen.getByText("https://claude.ai")).toBeInTheDocument()

    // Documentation starts expanded with docs:read selected; Profile starts collapsed
    const docsFolderBtn = screen.getByRole("button", { name: /Documentation/i })
    const profileFolderBtn = screen.getByRole("button", { name: /Profile/i })
    expect(docsFolderBtn).toHaveAttribute("aria-expanded", "true")
    expect(profileFolderBtn).toHaveAttribute("aria-expanded", "false")
    expect(
      screen.getByText("Granting 1 permission across 1 domain."),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /^Allow$/i }),
    ).toBeInTheDocument()

    // Expanding Profile folder reveals its scopes; toggling domain checkbox adds profile:read
    fireEvent.click(profileFolderBtn)
    expect(profileFolderBtn).toHaveAttribute("aria-expanded", "true")
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Select all Profile permissions" }),
    )
    expect(
      screen.getByText("Granting 2 permissions across 2 domains."),
    ).toBeInTheDocument()
  })

  it("includes Rabit MCP connection and tool call instructions in generated prompts", async () => {
    const registry = new CapabilityRegistry()
    const manifest = buildDocsManifestFromDirectory(
      path.resolve(process.cwd(), "content/docs"),
      "https://rabit1.vercel.app",
    )
    registerDocumentationCapabilities(
      registry,
      new DocumentationService(manifest),
    )

    const explainPrompt = registry
      .getPrompts(true)
      .find((p) => p.name === "explain_concept")!
    const parsed = explainPrompt.argsSchema.parse({
      topic: "Code and diagrams",
      level: "intermediate",
    })
    const rendered = await explainPrompt.build(parsed, {
      request: {
        requestId: "req-prompt-1",
        transport: "http",
        principal: { authenticated: false, scopes: ["docs:read"] },
        signal: new AbortController().signal,
        startedAt: Date.now(),
      },
    })
    const text = rendered.messages[0]?.content.text ?? ""
    expect(text).toContain("connected Rabit MCP server")
    expect(text).toContain("get_article")
    expect(text).toContain("an intermediate level")
  })

  it("renders ConnectionsListPanel with bounded scopes, trash icon actions, and stacked mobile table", () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <ConnectionsListPanel
          userId="user-test"
          factors={[]}
          initialConnections={[
            {
              id: "conn-claude-1",
              clientId: "897e4396-3265-4ebe-9a11-001122334455",
              clientName: "Claude",
              iconKey: "claude",
              authorizationId: "auth-claude-1",
              grantedScopes: [
                "docs:read",
                "themes:read",
                "themes:write",
                "themes:apply",
                "themes:delete",
                "appearance:read",
                "appearance:write",
                "fonts:read",
                "fonts:write",
                "profile:read",
                "learning:read",
                "learning:write",
                "workspace:read",
                "workspace:write",
              ],
              authorizedAt: "2026-12-04T14:40:00.000Z",
              revokedAt: null,
              lastActivityAt: "2026-12-04T15:33:00.000Z",
              requestCount: 8,
              status: "active",
              source: "oauth_provider",
            },
          ]}
        />
      </QueryClientProvider>,
    )

    const view = within(container)
    const tableSection = container.querySelector("section.foundation-table")
    expect(tableSection).toHaveAttribute("data-stacked-on-narrow", "true")
    expect(view.getByText("docs:read")).toBeInTheDocument()
    expect(view.getByText("themes:read")).toBeInTheDocument()
    expect(view.getByText("+12 more")).toBeInTheDocument()
    expect(view.queryByText("workspace:write")).not.toBeInTheDocument()
    expect(view.getByText("8 requests")).toBeInTheDocument()
    expect(
      view.getByRole("button", { name: "Revoke all (1)" }),
    ).toBeInTheDocument()
    expect(
      container.querySelector(".mcp-connection-row-actions"),
    ).toBeInTheDocument()
    expect(view.getByRole("button", { name: "Revoke" })).toBeInTheDocument()
  })
})
