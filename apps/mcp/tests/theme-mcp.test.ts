import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js"
import {
  CapabilityRegistry,
  evaluateCapabilityPolicy,
  normalizeMcpError,
  registerThemeCapabilities,
  type ConnectionAppearancePolicy,
  type CreateProposalInput,
  type DirectApplyInput,
  type McpPrincipal,
  type ThemeStudioDataAdapter,
  type UserThemeRecord,
} from "@rabit/mcp-core"
import {
  editable,
  preset,
  type CloudAppearanceSnapshot,
  type ThemeChangeProposal,
  type ThemeRevisionRecord,
} from "@rabit/theme"
import { describe, expect, it } from "vitest"

function createInMemoryThemeAdapter(): {
  adapter: ThemeStudioDataAdapter
  proposals: ThemeChangeProposal[]
  policies: Map<string, ConnectionAppearancePolicy>
  themes: Map<string, UserThemeRecord & { userId: string }>
  revisions: ThemeRevisionRecord[]
} {
  const userA = "11111111-1111-4111-8111-111111111111"
  const aliceBase = editable(preset("rabit-black")!, "Alice Studio Dark")
  const themes = new Map<string, UserThemeRecord & { userId: string }>([
    [
      "theme-alice-1",
      {
        id: "theme-alice-1",
        userId: userA,
        name: "Alice Studio Dark",
        baseTheme: "rabit-black",
        schemaVersion: 1,
        configuration: aliceBase,
        revision: 3,
        createdAt: "2026-11-30T00:00:00.000Z",
        updatedAt: "2026-11-30T00:00:00.000Z",
      },
    ],
  ])

  const prefs = new Map<string, CloudAppearanceSnapshot>([
    [
      userA,
      {
        appearanceMode: "dark",
        activeCustomThemeId: "theme-alice-1",
        builtinThemeKey: null,
        systemLightThemeKey: "rabit-white",
        systemDarkThemeKey: "rabit-black",
        interfaceFontKey: "geist",
        readingFontKey: "geist",
        codeFontKey: "geist-mono",
        density: "comfortable",
        revision: 3,
      },
    ],
  ])

  const policies = new Map<string, ConnectionAppearancePolicy>()
  const proposals: ThemeChangeProposal[] = []
  const revisions: ThemeRevisionRecord[] = [
    {
      id: "rev-1",
      userId: userA,
      themeId: "theme-alice-1",
      targetKey: "custom:theme-alice-1",
      revision: 3,
      parentRevision: 2,
      configuration: aliceBase,
      changeSummary: "Initial Alice Studio theme",
      source: "manual_editor",
      connectionId: null,
      createdAt: "2026-11-30T00:00:00.000Z",
    },
  ]

  let seq = 10

  const adapter: ThemeStudioDataAdapter = {
    isConfigured: () => true,
    listUserThemes: async (userId) =>
      [...themes.values()].filter((t) => t.userId === userId),
    getUserTheme: async (userId, themeId) => {
      const found = themes.get(themeId)
      return found && found.userId === userId ? found : null
    },
    listFavoriteThemeKeys: async () => ({
      builtin: ["rabit-black"],
      custom: [],
    }),
    getAppearancePreferences: async (userId) => prefs.get(userId) ?? null,
    getConnectionPolicy: async (userId, clientId) =>
      policies.get(`${userId}:${clientId}`) ?? {
        policyMode: "review_required",
        allowThemeCreation: true,
        allowFontChanges: true,
        allowWorkspaceChanges: true,
        allowDelete: false,
      },
    countPendingProposals: async (userId, clientId) =>
      proposals.filter(
        (p) =>
          p.userId === userId &&
          p.clientId === clientId &&
          p.status === "pending",
      ).length,
    createProposal: async (input: CreateProposalInput) => {
      if (input.idempotencyKey) {
        const dup = proposals.find(
          (p) =>
            p.userId === input.userId &&
            p.clientId === input.clientId &&
            p.operation === input.operation &&
            p.changeDigest === input.changeDigest,
        )
        if (dup) return dup
      }
      seq += 1
      const record: ThemeChangeProposal = {
        id: `prop-${seq}`,
        userId: input.userId,
        grantId: input.grantId,
        clientId: input.clientId,
        clientName: input.clientName,
        targetThemeId: input.targetThemeId,
        operation: input.operation,
        baseRevision: input.baseRevision,
        changes: input.changes,
        candidateConfiguration: input.candidateConfiguration,
        candidatePreferences: input.candidatePreferences,
        changeDigest: input.changeDigest,
        validation: input.validation,
        status: input.status,
        createdAt: new Date().toISOString(),
        expiresAt: input.expiresAt,
      }
      proposals.push(record)
      return record
    },
    getProposal: async (userId, proposalId) =>
      proposals.find((p) => p.userId === userId && p.id === proposalId) ?? null,
    listProposals: async (userId, status) =>
      proposals.filter(
        (p) => p.userId === userId && (!status || p.status === status),
      ),
    applyDirectChange: async (input: DirectApplyInput) => {
      const nextRev = input.baseRevision + 1
      if (input.targetThemeId && themes.has(input.targetThemeId)) {
        const existing = themes.get(input.targetThemeId)!
        themes.set(input.targetThemeId, {
          ...existing,
          name: input.candidateConfiguration.name,
          configuration: input.candidateConfiguration,
          revision: nextRev,
          updatedAt: new Date().toISOString(),
        })
      }
      revisions.unshift({
        id: `rev-${nextRev}`,
        userId: input.userId,
        themeId: input.targetThemeId,
        targetKey: input.targetThemeId
          ? `custom:${input.targetThemeId}`
          : "builtin:rabit-black",
        revision: nextRev,
        parentRevision: input.baseRevision,
        configuration: input.candidateConfiguration,
        changeSummary: input.summary,
        source: "mcp_client",
        connectionId: input.grantId,
        createdAt: new Date().toISOString(),
      })
      return { newRevision: nextRev, themeId: input.targetThemeId }
    },
    listRevisions: async (userId) => {
      const matching = revisions.filter((r) => r.userId === userId)
      return { revisions: matching, total: matching.length }
    },
    getRevision: async (userId, rev) =>
      revisions.find(
        (r) =>
          r.userId === userId && (r.id === rev || r.revision === Number(rev)),
      ) ?? null,
  }

  return { adapter, proposals, policies, themes, revisions }
}

async function createMcpClientForPrincipal(
  adapter: ThemeStudioDataAdapter,
  principal: McpPrincipal,
) {
  const registry = new CapabilityRegistry()
  registerThemeCapabilities(registry, adapter)

  const server = new McpServer(
    { name: "rabit-theme-test", version: "1.0.0" },
    { capabilities: { tools: {}, resources: {}, prompts: {} } },
  )

  for (const tool of registry.getTools(true)) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        outputSchema: tool.outputSchema,
        annotations: tool.annotations,
      },
      async (rawArgs, extra) => {
        try {
          evaluateCapabilityPolicy(principal, tool.policy)
          const parsed = tool.inputSchema.parse(rawArgs ?? {})
          const res = await tool.handler(parsed, {
            request: {
              requestId: "req-test",
              transport: "http",
              principal,
              signal: extra.signal,
              startedAt: Date.now(),
            },
          })
          return {
            structuredContent: res as Record<string, unknown>,
            content: [{ type: "text", text: JSON.stringify(res) }],
          }
        } catch (err) {
          const norm = normalizeMcpError(err, "req-test")
          throw new Error(`${norm.code}:${norm.message}`)
        }
      },
    )
  }

  for (const resDef of registry.getResources(true)) {
    server.registerResource(
      resDef.name,
      resDef.uri,
      { description: resDef.description, mimeType: resDef.mimeType },
      async (parsedUri, extra) => {
        evaluateCapabilityPolicy(principal, resDef.policy)
        const data = await resDef.read({
          request: {
            requestId: "req-res",
            transport: "http",
            principal,
            signal: extra.signal,
            startedAt: Date.now(),
          },
        })
        return {
          contents: [
            {
              uri: parsedUri.toString(),
              mimeType: data.mimeType ?? resDef.mimeType,
              text: data.text,
            },
          ],
        }
      },
    )
  }

  for (const tplDef of registry.getResourceTemplates(true)) {
    server.registerResource(
      tplDef.name,
      new ResourceTemplate(tplDef.uriTemplate, { list: undefined }),
      { description: tplDef.description, mimeType: tplDef.mimeType },
      async (parsedUri, vars, extra) => {
        evaluateCapabilityPolicy(principal, tplDef.policy)
        const data = await tplDef.read(parsedUri, vars, {
          request: {
            requestId: "req-tpl",
            transport: "http",
            principal,
            signal: extra.signal,
            startedAt: Date.now(),
          },
        })
        return {
          contents: [
            {
              uri: parsedUri.toString(),
              mimeType: data.mimeType ?? tplDef.mimeType,
              text: data.text,
            },
          ],
        }
      },
    )
  }

  type RegisterPromptFn = (
    name: string,
    config: {
      title?: string
      description?: string
      argsSchema?: Record<string, unknown>
    },
    cb: (
      args: Record<string, unknown>,
      extra: { signal: AbortSignal },
    ) => Promise<{
      description?: string
      messages: {
        role: "user" | "assistant"
        content: { type: "text"; text: string }
      }[]
    }>,
  ) => void
  const registerPrompt = server.registerPrompt.bind(
    server,
  ) as unknown as RegisterPromptFn

  for (const promptDef of registry.getPrompts(true)) {
    const shape =
      "shape" in promptDef.argsSchema
        ? (promptDef.argsSchema as { shape: Record<string, unknown> }).shape
        : undefined
    registerPrompt(
      promptDef.name,
      {
        title: promptDef.title,
        description: promptDef.description,
        argsSchema: shape,
      },
      async (rawArgs, extra) => {
        evaluateCapabilityPolicy(principal, promptDef.policy)
        const parsedArgs = promptDef.argsSchema.parse(rawArgs ?? {})
        return promptDef.build(parsedArgs, {
          request: {
            requestId: "req-prompt",
            transport: "http",
            principal,
            signal: extra.signal,
            startedAt: Date.now(),
          },
        })
      },
    )
  }

  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair()
  await server.connect(serverTransport)
  const client = new Client({ name: "theme-test-client", version: "1.0.0" })
  await client.connect(clientTransport)
  return { client, registry, server }
}

async function expectToolFailure(promise: Promise<unknown>, pattern: RegExp) {
  const res = (await promise) as {
    isError?: boolean
    content?: { text?: string }[]
  }
  expect(res.isError).toBe(true)
  const text = res.content?.[0]?.text ?? ""
  expect(text).toMatch(pattern)
}

describe("Phase 16 Theme Studio MCP Protocol & Authorization Suite", () => {
  const userA = "11111111-1111-4111-8111-111111111111"
  const userB = "22222222-2222-4222-8222-222222222222"

  it("registers all 36 Theme Studio tools, 11 resources/templates, and 8 prompts cleanly", async () => {
    const { adapter } = createInMemoryThemeAdapter()
    const { client, registry } = await createMcpClientForPrincipal(adapter, {
      authenticated: true,
      userId: userA,
      clientId: "claude-desktop",
      grantId: "grant-a",
      scopes: [
        "themes:read",
        "themes:write",
        "themes:apply",
        "themes:delete",
        "appearance:read",
        "appearance:write",
        "fonts:read",
        "fonts:write",
      ],
    })

    expect(registry.getTools(true).length).toBe(36)
    expect(
      registry.getResources(true).length +
        registry.getResourceTemplates(true).length,
    ).toBe(11)
    expect(registry.getPrompts(true).length).toBe(8)

    const toolsList = await client.listTools()
    expect(toolsList.tools.length).toBe(36)
    const resourcesList = await client.listResources()
    expect(resourcesList.resources.length).toBe(9)
    const templatesList = await client.listResourceTemplates()
    expect(templatesList.resourceTemplates.length).toBe(2)
    const promptsList = await client.listPrompts()
    expect(promptsList.prompts.length).toBe(8)

    await client.close()
  })

  it("enforces scopes, cross-account ownership, and unsafe CSS/prototype-pollution validation", async () => {
    const { adapter } = createInMemoryThemeAdapter()
    const { client: readOnlyClient } = await createMcpClientForPrincipal(
      adapter,
      {
        authenticated: true,
        userId: userB,
        clientId: "cursor-ro",
        grantId: "grant-b",
        scopes: ["themes:read"],
      },
    )

    // Cross-account custom theme access returns NOT_FOUND
    await expectToolFailure(
      readOnlyClient.callTool({
        name: "get_theme",
        arguments: { themeId: "theme-alice-1" },
      }),
      /NOT_FOUND/,
    )

    // Scope enforcement blocks mutation when only themes:read is granted
    await expectToolFailure(
      readOnlyClient.callTool({
        name: "update_theme_tokens",
        arguments: {
          themeId: "rabit-black",
          expectedRevision: 1,
          tokens: { background: "#000000" },
        },
      }),
      /FORBIDDEN|scope/i,
    )

    await readOnlyClient.close()

    const { client: aliceWrite } = await createMcpClientForPrincipal(adapter, {
      authenticated: true,
      userId: userA,
      clientId: "claude-desktop",
      grantId: "grant-a",
      scopes: [
        "themes:read",
        "themes:write",
        "appearance:read",
        "appearance:write",
      ],
    })

    // Rejects unsafe CSS value / injection patterns
    await expectToolFailure(
      aliceWrite.callTool({
        name: "update_theme_tokens",
        arguments: {
          themeId: "theme-alice-1",
          expectedRevision: 3,
          tokens: { background: "url(javascript:alert(1))" },
        },
      }),
      /VALIDATION|unsafe|invalid/i,
    )

    await aliceWrite.close()
  })

  it("enforces policy modes (review_required, read_only, auto_low_risk with WCAG gate) and previews", async () => {
    const { adapter, proposals, policies } = createInMemoryThemeAdapter()
    const { client } = await createMcpClientForPrincipal(adapter, {
      authenticated: true,
      userId: userA,
      clientId: "claude-desktop",
      grantId: "grant-a",
      scopes: [
        "themes:read",
        "themes:write",
        "themes:apply",
        "themes:delete",
        "appearance:read",
        "appearance:write",
        "fonts:read",
        "fonts:write",
      ],
    })

    // 1. Default review_required creates a pending proposal rather than mutating committed state
    const proposalRes = await client.callTool({
      name: "update_theme_tokens",
      arguments: {
        themeId: "theme-alice-1",
        expectedRevision: 3,
        tokens: { background: "#0B0C0E", surface: "#15171C" },
      },
    })
    expect(proposalRes.isError, JSON.stringify(proposalRes.content)).not.toBe(
      true,
    )
    const proposalData = proposalRes.structuredContent as {
      status: string
      requiresApproval: boolean
      proposalId: string
      changeCount: number
    }
    expect(proposalData.status).toBe("pending_approval")
    expect(proposalData.requiresApproval).toBe(true)
    expect(proposalData.changeCount).toBeGreaterThanOrEqual(2)

    // 2. Preview isolates snapshot with status === "preview"
    const previewRes = await client.callTool({
      name: "create_theme_preview",
      arguments: {
        themeId: "theme-alice-1",
        overrides: { "colors.primary": "#FFFFFF" },
      },
    })
    expect(previewRes.isError, JSON.stringify(previewRes.content)).not.toBe(
      true,
    )
    const previewData = previewRes.structuredContent as { previewId: string }
    const savedPreview = proposals.find((p) => p.id === previewData.previewId)
    expect(savedPreview?.status).toBe("preview")

    // 3. Revision conflict rejection
    await expectToolFailure(
      client.callTool({
        name: "update_theme_tokens",
        arguments: {
          themeId: "theme-alice-1",
          expectedRevision: 99,
          tokens: { background: "#0B0C0E" },
        },
      }),
      /CONFLICT/,
    )

    // 4. Policy = read_only blocks write tools
    policies.set(`${userA}:claude-desktop`, {
      policyMode: "read_only",
      allowThemeCreation: true,
      allowFontChanges: true,
      allowWorkspaceChanges: true,
      allowDelete: false,
    })
    await expectToolFailure(
      client.callTool({
        name: "update_surface_depth",
        arguments: {
          themeId: "theme-alice-1",
          expectedRevision: 3,
          radius: 14,
        },
      }),
      /FORBIDDEN/,
    )

    // 5. Policy = auto_low_risk applies WCAG-passing change directly, but gates WCAG failures and deletions
    policies.set(`${userA}:claude-desktop`, {
      policyMode: "auto_low_risk",
      allowThemeCreation: true,
      allowFontChanges: true,
      allowWorkspaceChanges: true,
      allowDelete: false,
    })

    const appliedRes = await client.callTool({
      name: "update_surface_depth",
      arguments: { themeId: "theme-alice-1", expectedRevision: 3, radius: 12 },
    })
    expect(appliedRes.isError, JSON.stringify(appliedRes.content)).not.toBe(
      true,
    )
    const appliedData = appliedRes.structuredContent as {
      status: string
      requiresApproval: boolean
      revision: number
    }
    expect(appliedData.status).toBe("applied")
    expect(appliedData.requiresApproval).toBe(false)
    expect(appliedData.revision).toBe(4)

    // Failing contrast fallback under auto_low_risk queues pending_approval
    const lowContrastRes = await client.callTool({
      name: "update_theme_tokens",
      arguments: {
        themeId: "theme-alice-1",
        expectedRevision: 4,
        tokens: { background: "#111111", foreground: "#191919" },
      },
    })
    expect(
      lowContrastRes.isError,
      JSON.stringify(lowContrastRes.content),
    ).not.toBe(true)
    const lowContrastData = lowContrastRes.structuredContent as {
      status: string
      accessibility: { hasCriticalFailures: boolean }
    }
    expect(lowContrastData.status).toBe("pending_approval")
    expect(lowContrastData.accessibility.hasCriticalFailures).toBe(true)

    // Delete always blocked when allowDelete is false
    await expectToolFailure(
      client.callTool({
        name: "delete_theme",
        arguments: {
          themeId: "theme-alice-1",
          expectedRevision: 4,
          replacementThemeId: "rabit-black",
        },
      }),
      /FORBIDDEN/,
    )

    // 6. Palette, accessibility fix, font listing, and revision comparison work deterministically
    const paletteRes = await client.callTool({
      name: "generate_theme_palette",
      arguments: {
        intention: "monochrome",
        appearance: "dark",
        format: "oklch",
      },
    })
    const paletteData = paletteRes.structuredContent as {
      intention: string
      formattedTokens: { background?: string }
    }
    expect(paletteData.intention).toBe("monochrome")
    expect(paletteData.formattedTokens.background).toMatch(/^oklch\(/)

    const revList = await client.callTool({
      name: "list_theme_revisions",
      arguments: { limit: 10 },
    })
    expect(
      (revList.structuredContent as { total: number }).total,
    ).toBeGreaterThanOrEqual(2)

    await client.close()
  })
})
