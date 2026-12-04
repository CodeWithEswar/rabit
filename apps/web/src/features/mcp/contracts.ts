import type { McpClientId, ScopeDefinition } from "@rabit/mcp-core/contracts"
import { z } from "zod"

export type McpConsoleSectionId =
  | "overview"
  | "connections"
  | "tools"
  | "resources"
  | "prompts"
  | "activity"
  | "permissions"
  | "setup"
  | "settings"

export interface McpNavItem {
  id: McpConsoleSectionId
  label: string
  href: string
  description: string
  requiresAuth: boolean
}

export const mcpNavigationItems: readonly McpNavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/settings/mcp",
    description: "Server status, endpoint, and active connections.",
    requiresAuth: true,
  },
  {
    id: "connections",
    label: "Connections",
    href: "/settings/mcp/connections",
    description: "Authorized OAuth 2.1 applications and access revocation.",
    requiresAuth: true,
  },
  {
    id: "tools",
    label: "Tools",
    href: "/settings/mcp/tools",
    description: "Schema-driven interactive MCP tool explorer.",
    requiresAuth: true,
  },
  {
    id: "resources",
    label: "Resources",
    href: "/settings/mcp/resources",
    description: "Read published resources and parameterized templates.",
    requiresAuth: true,
  },
  {
    id: "prompts",
    label: "Prompts",
    href: "/settings/mcp/prompts",
    description: "Inspect and render grounded MCP prompt templates.",
    requiresAuth: true,
  },
  {
    id: "activity",
    label: "Activity",
    href: "/settings/mcp/activity",
    description: "Recorded request history, latency metrics, and usage charts.",
    requiresAuth: true,
  },
  {
    id: "permissions",
    label: "Permissions",
    href: "/settings/mcp/permissions",
    description: "Manage granted scopes and inspect policy rules.",
    requiresAuth: true,
  },
  {
    id: "setup",
    label: "Setup",
    href: "/settings/mcp/setup",
    description: "Client integration guides and configuration snippets.",
    requiresAuth: false,
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings/mcp/settings",
    description: "Console inspector, formatting, and telemetry preferences.",
    requiresAuth: true,
  },
]

export const mcpKeys = {
  all: (userId: string) => ["mcp", userId] as const,
  overview: (userId: string) => ["mcp", userId, "overview"] as const,
  health: (userId: string) => ["mcp", userId, "health"] as const,
  connections: (userId: string) => ["mcp", userId, "connections"] as const,
  connectionDetail: (userId: string, grantId: string) =>
    ["mcp", userId, "connections", grantId] as const,
  activity: (
    userId: string,
    filters: {
      search?: string
      clientId?: string
      capability?: string
      outcome?: string
      days?: number
      page?: number
      pageSize?: number
    },
  ) => ["mcp", userId, "activity", filters] as const,
  usage: (userId: string, days: number) =>
    ["mcp", userId, "usage", days] as const,
  preferences: (userId: string) => ["mcp", userId, "preferences"] as const,
}

export const mcpHealthStatusSchema = z.object({
  status: z.enum(["operational", "degraded", "unavailable", "unconfigured"]),
  checkedAt: z.string(),
  endpoint: z.string().nullable(),
  isLocalDevelopment: z.boolean(),
  docsReady: z.boolean().nullable(),
  oauthConfigured: z.boolean().nullable(),
  statusCode: z.number().int().nullable(),
  message: z.string(),
})
export type McpHealthStatus = z.infer<typeof mcpHealthStatusSchema>

export const mcpConnectionSummarySchema = z.object({
  id: z.string(),
  clientId: z.string(),
  clientName: z.string(),
  iconKey: z.enum([
    "claude",
    "cursor",
    "vscode",
    "chatgpt",
    "antigravity",
    "custom",
  ]),
  authorizationId: z.string().nullable(),
  grantedScopes: z.array(z.string()),
  authorizedAt: z.string(),
  revokedAt: z.string().nullable(),
  lastActivityAt: z.string().nullable(),
  requestCount: z.number().int(),
  status: z.enum(["active", "revoked"]),
  source: z.enum(["rabit_grant", "oauth_provider"]),
})
export type McpConnectionSummary = z.infer<typeof mcpConnectionSummarySchema>

export const mcpConnectionListResponseSchema = z.object({
  connections: z.array(mcpConnectionSummarySchema),
  activeCount: z.number().int(),
})

export const mcpActivityEventSchema = z.object({
  id: z.string(),
  grantId: z.string().nullable(),
  clientId: z.string(),
  clientName: z.string(),
  capabilityName: z.string(),
  capabilityType: z.enum(["tool", "resource", "prompt"]),
  outcome: z.enum(["success", "error", "denied", "timeout", "cancelled"]),
  authOutcome: z.enum([
    "allowed",
    "public",
    "unauthenticated",
    "scope_denied",
    "grant_revoked",
  ]),
  errorCode: z.string().nullable(),
  durationMs: z.number().int(),
  requestId: z.string(),
  transport: z.enum(["http", "stdio", "console"]),
  occurredAt: z.string(),
})
export type McpActivityEvent = z.infer<typeof mcpActivityEventSchema>

export const mcpConnectionDetailResponseSchema = z.object({
  connection: mcpConnectionSummarySchema.extend({
    errorCount: z.number().int(),
  }),
  recentActivity: z.array(mcpActivityEventSchema),
  relatedSecurityEvents: z.array(
    z.object({
      id: z.string(),
      eventType: z.string(),
      outcome: z.string(),
      requestId: z.string().nullable(),
      occurredAt: z.string(),
    }),
  ),
  revocationSemantics: z.string(),
})
export type McpConnectionDetailResponse = z.infer<
  typeof mcpConnectionDetailResponseSchema
>

export const mcpActivityQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  clientId: z.string().trim().max(200).optional(),
  capability: z.string().trim().max(120).optional(),
  outcome: z
    .enum(["success", "error", "denied", "timeout", "cancelled"])
    .optional(),
  days: z.coerce.number().int().min(1).max(90).default(7),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
})

export const mcpUsageSummarySchema = z.object({
  days: z.number().int(),
  totalRequests: z.number().int(),
  successCount: z.number().int(),
  errorCount: z.number().int(),
  deniedCount: z.number().int(),
  medianLatencyMs: z.number(),
  p95LatencyMs: z.number(),
  topCapabilities: z.array(
    z.object({
      capability_name: z.string(),
      capability_type: z.string(),
      count: z.number().int(),
    }),
  ),
  byClient: z.array(
    z.object({
      client_id: z.string(),
      client_name: z.string(),
      count: z.number().int(),
    }),
  ),
  dailySeries: z.array(
    z.object({
      bucket: z.string(),
      total: z.number().int(),
      success: z.number().int(),
      failed: z.number().int(),
    }),
  ),
})
export type McpUsageSummary = z.infer<typeof mcpUsageSummarySchema>

export const mcpActivityListResponseSchema = z.object({
  events: z.array(mcpActivityEventSchema),
  totalCount: z.number().int(),
  usage: mcpUsageSummarySchema,
})
export type McpActivityListResponse = z.infer<
  typeof mcpActivityListResponseSchema
>

export const mcpPreferencesSchema = z.object({
  responsePresentation: z.enum(["structured", "markdown", "raw"]),
  jsonIndent: z.union([z.literal(2), z.literal(4)]),
  jsonExpandedDepth: z.number().int().min(1).max(4),
  defaultActivityDays: z.union([
    z.literal(1),
    z.literal(7),
    z.literal(30),
    z.literal(90),
  ]),
  storeLocalHistory: z.boolean(),
  revision: z.number().int().min(1).optional(),
})
export type McpPreferences = z.infer<typeof mcpPreferencesSchema>

export const defaultMcpPreferences: McpPreferences = {
  responsePresentation: "structured",
  jsonIndent: 2,
  jsonExpandedDepth: 2,
  defaultActivityDays: 7,
  storeLocalHistory: false,
  revision: 1,
}

export const mcpExplorerExecuteRequestSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("tool"),
    name: z.string().trim().min(1).max(64),
    arguments: z.record(z.string(), z.unknown()).default({}),
    grantedScopes: z
      .array(z.string().trim().min(1).max(64))
      .max(12)
      .default(["docs:read"]),
  }),
  z.object({
    kind: z.literal("resource"),
    uri: z.string().trim().min(1).max(320),
    grantedScopes: z
      .array(z.string().trim().min(1).max(64))
      .max(12)
      .default(["docs:read"]),
  }),
  z.object({
    kind: z.literal("prompt"),
    name: z.string().trim().min(1).max(64),
    arguments: z.record(z.string(), z.string()).default({}),
    grantedScopes: z
      .array(z.string().trim().min(1).max(64))
      .max(12)
      .default(["docs:read"]),
  }),
])

export type McpExplorerExecuteRequest = z.infer<
  typeof mcpExplorerExecuteRequestSchema
>

export const mcpExplorerExecuteResponseSchema = z.object({
  requestId: z.string(),
  durationMs: z.number().int(),
  isError: z.boolean(),
  kind: z.enum(["tool", "resource", "prompt"]),
  target: z.string(),
  structuredContent: z.record(z.string(), z.unknown()).nullable().optional(),
  content: z
    .array(
      z.object({
        type: z.string(),
        text: z.string().optional(),
        mimeType: z.string().optional(),
        uri: z.string().optional(),
        data: z.string().optional(),
      }),
    )
    .optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string(),
      }),
    )
    .optional(),
  byteLength: z.number().int(),
})
export type McpExplorerExecuteResponse = z.infer<
  typeof mcpExplorerExecuteResponseSchema
>

export function detectClientIconKey(clientName: string): McpClientId {
  const lower = clientName.toLowerCase()
  if (lower.includes("claude")) return "claude"
  if (lower.includes("cursor")) return "cursor"
  if (lower.includes("vs code") || lower.includes("vscode")) return "vscode"
  if (lower.includes("chatgpt") || lower.includes("openai")) return "chatgpt"
  if (lower.includes("antigravity")) return "antigravity"
  return "custom"
}

export function formatMcpTimestamp(iso: string | null | undefined): string {
  if (!iso) return "Never"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "Unavailable"
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

export function summarizeConnectionScopes(
  scopes: readonly string[],
  maxVisible = 2,
): {
  visible: readonly string[]
  overflowCount: number
  title: string
} {
  const limit = Math.max(0, maxVisible)
  return {
    visible: scopes.slice(0, limit),
    overflowCount: Math.max(0, scopes.length - limit),
    title: scopes.join(", "),
  }
}

export function buildClientConfigSnippets(
  clientId: McpClientId,
  endpoint: string | null,
): {
  connectorUrl: string
  cliLabel?: string
  cliCommand?: string
  cliHint?: string
  appAction?: { label: string; href: string }
  remoteHttpSnippet: string | null
  remoteLabel: string
  stdioSnippet: string | null
  stdioLabel: string
} {
  const safeUrl = endpoint ?? "https://rabit-mcp.vercel.app/mcp"
  const stdioBlock = JSON.stringify(
    {
      mcpServers: {
        rabit: {
          command: "node",
          args: ["apps/mcp/dist/index.js", "--stdio"],
        },
      },
    },
    null,
    2,
  )

  switch (clientId) {
    case "vscode":
      return {
        connectorUrl: safeUrl,
        cliLabel: "VS Code MCP config (.vscode/mcp.json)",
        cliHint:
          "Add to your workspace .vscode/mcp.json file, then click Start on the rabit server entry.",
        remoteHttpSnippet: JSON.stringify(
          {
            servers: {
              rabit: {
                type: "http",
                url: safeUrl,
              },
            },
          },
          null,
          2,
        ),
        remoteLabel: ".vscode/mcp.json",
        stdioSnippet: JSON.stringify(
          {
            servers: {
              rabit: {
                type: "stdio",
                command: "node",
                args: ["apps/mcp/dist/index.js", "--stdio"],
              },
            },
          },
          null,
          2,
        ),
        stdioLabel: ".vscode/mcp.json (local docs STDIO)",
      }
    case "cursor":
      return {
        connectorUrl: safeUrl,
        cliLabel: "Cursor MCP config (.cursor/mcp.json)",
        cliHint:
          "Save into .cursor/mcp.json in your project or home directory, then reload Cursor MCP settings.",
        remoteHttpSnippet: JSON.stringify(
          {
            mcpServers: {
              rabit: {
                url: safeUrl,
              },
            },
          },
          null,
          2,
        ),
        remoteLabel: ".cursor/mcp.json",
        stdioSnippet: stdioBlock,
        stdioLabel: ".cursor/mcp.json (local docs STDIO)",
      }
    case "antigravity":
      return {
        connectorUrl: safeUrl,
        cliLabel: "Antigravity MCP config (mcp_config.json)",
        cliHint:
          "Add serverUrl to your Antigravity mcp_config.json and authorize via OAuth 2.1.",
        remoteHttpSnippet: JSON.stringify(
          {
            mcpServers: {
              rabit: {
                serverUrl: safeUrl,
              },
            },
          },
          null,
          2,
        ),
        remoteLabel: "mcp_config.json",
        stdioSnippet: stdioBlock,
        stdioLabel: "mcp_config.json (local docs STDIO)",
      }
    case "chatgpt":
      return {
        connectorUrl: safeUrl,
        remoteHttpSnippet: safeUrl,
        remoteLabel: "ChatGPT Connector Endpoint URL (OAuth 2.1)",
        stdioSnippet: null,
        stdioLabel: "STDIO not supported in ChatGPT web",
      }
    case "claude":
      return {
        connectorUrl: safeUrl,
        cliLabel: "Claude Code",
        cliCommand: `claude mcp add --scope user --transport http rabit ${safeUrl}`,
        cliHint:
          "Run it in your terminal to add Rabit to Claude Code, then start a new session. In the Claude app, add a custom connector with the address below instead.",
        appAction: {
          label: "Open Claude connectors",
          href: "https://claude.ai/customize/connectors",
        },
        remoteHttpSnippet: safeUrl,
        remoteLabel: "Address for the Claude app",
        stdioSnippet: stdioBlock,
        stdioLabel: "claude_desktop_config.json (local docs STDIO)",
      }
    case "custom":
    default:
      return {
        connectorUrl: safeUrl,
        cliLabel: "MCP Inspector / CLI",
        cliCommand: `npx @modelcontextprotocol/inspector ${safeUrl}`,
        cliHint:
          "Inspect live tools, resources, and prompts from any MCP 2025-11-25 client or SDK.",
        remoteHttpSnippet: JSON.stringify(
          {
            mcpServers: {
              rabit: {
                transport: "streamable-http",
                url: safeUrl,
                auth: "oauth2.1-pkce",
              },
            },
          },
          null,
          2,
        ),
        remoteLabel: "Streamable HTTP MCP client config",
        stdioSnippet: stdioBlock,
        stdioLabel: "Local STDIO command config",
      }
  }
}

export interface McpFieldOption {
  value: string
  label: string
  description?: string
}

export interface McpExplorerCatalog {
  byField: Record<string, readonly McpFieldOption[]>
  byToolField?: Record<string, Record<string, readonly McpFieldOption[]>>
  byPromptField?: Record<string, Record<string, readonly McpFieldOption[]>>
  defaultToolPayloads?: Record<string, Record<string, unknown>>
  defaultPromptArgs?: Record<string, Record<string, string>>
}

export function resolveMcpFieldOptions(
  catalog: McpExplorerCatalog | undefined,
  kind: "tool" | "prompt",
  targetName: string | undefined,
  fieldName: string,
): readonly McpFieldOption[] {
  if (!catalog) return []
  const scoped =
    kind === "tool"
      ? (targetName ? catalog.byToolField?.[targetName]?.[fieldName] : undefined)
      : (targetName ? catalog.byPromptField?.[targetName]?.[fieldName] : undefined)
  return scoped ?? catalog.byField[fieldName] ?? []
}

export function groupScopesByDomain(scopes: readonly ScopeDefinition[]) {
  const domainOrder: ScopeDefinition["domain"][] = [
    "docs",
    "profile",
    "themes",
    "learning",
    "workspace",
    "practice",
    "community",
  ]
  const domainLabels: Record<ScopeDefinition["domain"], string> = {
    docs: "Documentation",
    profile: "Profile",
    themes: "Themes",
    learning: "Learning",
    workspace: "Workspace",
    practice: "Practice",
    community: "Community",
  }

  return domainOrder
    .map((domain) => ({
      domain,
      label: domainLabels[domain],
      scopes: scopes.filter((scope) => scope.domain === domain),
    }))
    .filter((group) => group.scopes.length > 0)
}
