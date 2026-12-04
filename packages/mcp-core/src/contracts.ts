import { appError, type ErrorCode } from "@rabit/foundation/contracts"
import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js"
import { z } from "zod"

export const MCP_PRODUCT_NAME = "Rabit MCP" as const
export const MCP_SERVER_NAME = "rabit" as const
export const MCP_SERVER_VERSION = "1.0.0" as const
export const MCP_PROTOCOL_REVISION = "2025-11-25" as const
export const MCP_AUTH_MECHANISM = "OAuth 2.1 (PKCE + RFC 9728)" as const
export const MCP_SERVER_DESCRIPTION =
  "Secure access to Rabit's computer science knowledge, learning environment, personalization and developer tools." as const
export const MCP_TAGLINE = "Learn. Build. Evolve." as const

export type ScopeDomain =
  | "docs"
  | "profile"
  | "learning"
  | "themes"
  | "workspace"
  | "practice"
  | "community"

export type ScopeRiskLevel = "low" | "moderate" | "sensitive"

export interface ScopeDefinition {
  id: string
  name: string
  description: string
  domain: ScopeDomain
  operation: "read" | "write"
  risk: ScopeRiskLevel
  enabled: boolean
  verification: "none" | "recent" | "fresh"
}

export const scopeRegistry = {
  "docs:read": {
    id: "docs:read",
    name: "Read documentation, algorithms & public aptitude",
    description:
      "Search published Rabit articles, algorithm visualizers & benchmarks, aptitude lessons/formulas, and prerequisite graphs.",
    domain: "docs",
    operation: "read",
    risk: "low",
    enabled: true,
    verification: "none",
  },
  "profile:read": {
    id: "profile:read",
    name: "Read account profile",
    description:
      "Read your display name, username, bio, experience level, and geometric avatar metadata.",
    domain: "profile",
    operation: "read",
    risk: "moderate",
    enabled: true,
    verification: "none",
  },
  "themes:read": {
    id: "themes:read",
    name: "Read Theme Studio settings",
    description:
      "Read your saved cloud themes, built-in presets, accessibility reports, and revision history.",
    domain: "themes",
    operation: "read",
    risk: "low",
    enabled: true,
    verification: "none",
  },
  "themes:write": {
    id: "themes:write",
    name: "Propose and edit custom themes",
    description:
      "Create, update, duplicate, preview, and propose custom Theme Studio changes or revision restorations.",
    domain: "themes",
    operation: "write",
    risk: "moderate",
    enabled: true,
    verification: "recent",
  },
  "themes:apply": {
    id: "themes:apply",
    name: "Apply active theme",
    description:
      "Propose switching your active theme or light/dark/system appearance mode.",
    domain: "themes",
    operation: "write",
    risk: "moderate",
    enabled: true,
    verification: "recent",
  },
  "themes:delete": {
    id: "themes:delete",
    name: "Delete custom themes",
    description:
      "Propose deleting a user-created custom theme. Always requires explicit approval.",
    domain: "themes",
    operation: "write",
    risk: "sensitive",
    enabled: true,
    verification: "fresh",
  },
  "appearance:read": {
    id: "appearance:read",
    name: "Read workspace appearance",
    description:
      "Read workspace layout, Solid Bevel surface depth, scrollbar, and motion settings.",
    domain: "themes",
    operation: "read",
    risk: "low",
    enabled: true,
    verification: "none",
  },
  "appearance:write": {
    id: "appearance:write",
    name: "Propose workspace appearance changes",
    description:
      "Propose changes to Solid Bevel depth, workspace dimensions, and motion settings.",
    domain: "themes",
    operation: "write",
    risk: "moderate",
    enabled: true,
    verification: "recent",
  },
  "fonts:read": {
    id: "fonts:read",
    name: "Read font catalog and typography",
    description:
      "Inspect installed font families, pairings, and active typography settings.",
    domain: "themes",
    operation: "read",
    risk: "low",
    enabled: true,
    verification: "none",
  },
  "fonts:write": {
    id: "fonts:write",
    name: "Propose typography changes",
    description:
      "Propose font family, size, weight, line-height, and ligature changes.",
    domain: "themes",
    operation: "write",
    risk: "moderate",
    enabled: true,
    verification: "recent",
  },
  "learning:read": {
    id: "learning:read",
    name: "Read learning progress & aptitude practice",
    description:
      "Read roadmaps, milestones, skill trees, XP history, streaks, quests, achievements, leaderboards, and aptitude practice questions.",
    domain: "learning",
    operation: "read",
    risk: "low",
    enabled: true,
    verification: "none",
  },
  "learning:write": {
    id: "learning:write",
    name: "Update learning progress & practice",
    description:
      "Update learning objectives, topic completions, study targets, spaced repetition reviews, and aptitude practice submissions.",
    domain: "learning",
    operation: "write",
    risk: "moderate",
    enabled: true,
    verification: "none",
  },
  "workspace:read": {
    id: "workspace:read",
    name: "Read workspace items & study plans",
    description:
      "Read notebooks, private notes, bookmarks, collections, highlights, study sessions, flashcards, planner tasks, and graph links.",
    domain: "workspace",
    operation: "read",
    risk: "moderate",
    enabled: true,
    verification: "none",
  },
  "workspace:write": {
    id: "workspace:write",
    name: "Modify workspace items & study plans",
    description:
      "Create or edit notebooks, private notes, bookmarks, collections, highlights, flashcards, and study planner tasks.",
    domain: "workspace",
    operation: "write",
    risk: "sensitive",
    enabled: true,
    verification: "recent",
  },
  "practice:read": {
    id: "practice:read",
    name: "Read standalone coding practice suites",
    description:
      "Read dedicated Phase 21 assessment suites (upcoming phase — Aptitude & Algorithm practice currently uses learning:read and docs:read).",
    domain: "practice",
    operation: "read",
    risk: "low",
    enabled: false,
    verification: "none",
  },
  "practice:write": {
    id: "practice:write",
    name: "Submit standalone coding assessments",
    description: "Submit Phase 21 assessment responses (upcoming phase).",
    domain: "practice",
    operation: "write",
    risk: "moderate",
    enabled: false,
    verification: "recent",
  },
  "community:read": {
    id: "community:read",
    name: "Read community discussions",
    description: "Read Phase 17 public discussions and community profiles (upcoming phase).",
    domain: "community",
    operation: "read",
    risk: "low",
    enabled: false,
    verification: "none",
  },
  "community:write": {
    id: "community:write",
    name: "Post in community discussions",
    description: "Create discussions or replies in Phase 17 community feeds (upcoming phase).",
    domain: "community",
    operation: "write",
    risk: "sensitive",
    enabled: false,
    verification: "recent",
  },
} as const satisfies Record<string, ScopeDefinition>

export type RabitScopeId = keyof typeof scopeRegistry

export function listSupportedScopes(): ScopeDefinition[] {
  return Object.values(scopeRegistry)
}

export function listEnabledScopes(): ScopeDefinition[] {
  return Object.values(scopeRegistry).filter((scope) => scope.enabled)
}

export function isScopeEnabled(scopeId: string): scopeId is RabitScopeId {
  const entry = (scopeRegistry as Record<string, ScopeDefinition>)[scopeId]
  return Boolean(entry?.enabled)
}

export function getScopeDefinition(scopeId: string): ScopeDefinition | null {
  const entry = (scopeRegistry as Record<string, ScopeDefinition>)[scopeId]
  return entry ?? null
}

export function toCapabilityJsonSchema(
  schema: z.ZodTypeAny,
): Record<string, unknown> {
  try {
    const raw = z.toJSONSchema(schema, {
      unrepresentable: "any",
    })
    // Re-materialize via JSON round-trip so Zod v4's non-enumerable '~standard'
    // method container never crosses Next.js Server-to-Client RSC boundaries.
    return JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
  } catch {
    return { type: "object", properties: {} }
  }
}

export interface CapabilityPolicy {
  visibility: "public" | "authenticated"
  scopes: readonly RabitScopeId[]
  operation: "read" | "write"
  verification?: "none" | "recent" | "fresh"
  confirmation?: "none" | "required"
}

export interface McpPrincipal {
  authenticated: boolean
  userId?: string
  clientId?: string
  scopes: readonly string[]
  grantId?: string
  expiresAt?: number
}

export interface McpRequestContext {
  requestId: string
  transport: "http" | "stdio"
  principal: McpPrincipal
  signal: AbortSignal
  startedAt: number
  clientNetworkKey?: string
}

export class McpPolicyError extends Error {
  readonly code: ErrorCode
  readonly status: number

  constructor(code: ErrorCode, message: string, status = 403) {
    super(message)
    this.code = code
    this.status = status
  }
}

/**
 * Centralized capability policy & ownership evaluator.
 * Capability listing filtering never replaces invocation-time enforcement.
 */
export function evaluateCapabilityPolicy(
  principal: McpPrincipal,
  policy: CapabilityPolicy,
  resourceOwnerId?: string,
): void {
  if (policy.visibility === "authenticated") {
    if (!principal.authenticated || !principal.userId) {
      throw new McpPolicyError(
        "UNAUTHENTICATED",
        "Authentication with an authorized OAuth 2.1 token is required.",
        401,
      )
    }
    if (
      principal.expiresAt !== undefined &&
      principal.expiresAt * 1000 <= Date.now()
    ) {
      throw new McpPolicyError(
        "UNAUTHENTICATED",
        "The presented access token has expired.",
        401,
      )
    }
    for (const requiredScope of policy.scopes) {
      if (!principal.scopes.includes(requiredScope)) {
        throw new McpPolicyError(
          "FORBIDDEN",
          `Missing required scope: ${requiredScope}.`,
          403,
        )
      }
    }
  }

  if (
    resourceOwnerId !== undefined &&
    (!principal.userId || principal.userId !== resourceOwnerId)
  ) {
    throw new McpPolicyError(
      "FORBIDDEN",
      "Cross-account resource access is not permitted.",
      403,
    )
  }
}

export type ToolHandlerContext = {
  request: McpRequestContext
}

export interface RabitToolDefinition<
  TInput extends z.ZodTypeAny = z.ZodTypeAny,
  TOutput extends z.ZodTypeAny = z.ZodTypeAny,
> {
  name: string
  title: string
  description: string
  domain: ScopeDomain
  inputSchema: TInput
  outputSchema: TOutput
  policy: CapabilityPolicy
  annotations: ToolAnnotations
  available?: () => boolean
  handler: (
    input: z.infer<TInput>,
    ctx: ToolHandlerContext,
  ) => Promise<z.infer<TOutput>> | z.infer<TOutput>
}

export interface RabitResourceDefinition {
  name: string
  uri: string
  title: string
  description: string
  mimeType: string
  domain: ScopeDomain
  policy: CapabilityPolicy
  available?: () => boolean
  read: (
    ctx: ToolHandlerContext,
  ) => Promise<{ text: string; mimeType?: string }>
}

export interface RabitResourceTemplateDefinition {
  name: string
  uriTemplate: string
  title: string
  description: string
  mimeType: string
  domain: ScopeDomain
  policy: CapabilityPolicy
  available?: () => boolean
  list?: (ctx: ToolHandlerContext) => Promise<
    readonly {
      uri: string
      name: string
      title?: string
      description?: string
      mimeType?: string
    }[]
  >
  read: (
    uri: URL,
    variables: Record<string, string | string[]>,
    ctx: ToolHandlerContext,
  ) => Promise<{ text: string; mimeType?: string }>
}

export interface RabitPromptDefinition<
  TArgs extends z.ZodTypeAny = z.ZodTypeAny,
> {
  name: string
  title: string
  description: string
  domain: ScopeDomain
  argsSchema: TArgs
  policy: CapabilityPolicy
  available?: () => boolean
  build: (
    args: z.infer<TArgs>,
    ctx: ToolHandlerContext,
  ) => Promise<{
    description?: string
    messages: {
      role: "user" | "assistant"
      content: { type: "text"; text: string }
    }[]
  }>
}

export type PlannedCapabilityEntry = {
  name: string
  domain: ScopeDomain
  kind: "tool" | "prompt" | "resource"
  description: string
  implemented: boolean
  reason?: string
}

/**
 * Planned 51-tool ecosystem roadmap. Unimplemented items remain unregistered
 * and unadvertised at runtime until backed by real working features.
 */
export const plannedCapabilitiesManifest: readonly PlannedCapabilityEntry[] = [
  // Documentation (10)
  {
    name: "search_docs",
    domain: "docs",
    kind: "tool",
    description: "Search published Rabit articles",
    implemented: true,
  },
  {
    name: "get_article",
    domain: "docs",
    kind: "tool",
    description: "Retrieve article content or section",
    implemented: true,
  },
  {
    name: "list_subjects",
    domain: "docs",
    kind: "tool",
    description: "List published knowledge subjects",
    implemented: true,
  },
  {
    name: "list_chapters",
    domain: "docs",
    kind: "tool",
    description: "List chapter hierarchy for a subject",
    implemented: true,
  },
  {
    name: "get_code_examples",
    domain: "docs",
    kind: "tool",
    description: "Extract code examples from an article",
    implemented: true,
  },
  {
    name: "get_related_topics",
    domain: "docs",
    kind: "tool",
    description: "Read related article references",
    implemented: true,
  },
  {
    name: "get_prerequisites",
    domain: "docs",
    kind: "tool",
    description: "Read topic prerequisite graph",
    implemented: true,
  },
  {
    name: "get_complexity",
    domain: "docs",
    kind: "tool",
    description: "Read structured algorithm complexity table",
    implemented: true,
  },
  {
    name: "get_diagram",
    domain: "docs",
    kind: "tool",
    description: "Extract Mermaid diagrams from an article",
    implemented: true,
  },
  {
    name: "get_article_metadata",
    domain: "docs",
    kind: "tool",
    description: "Read frontmatter metadata and headings",
    implemented: true,
  },
  // Theme Studio (36 — backed by @rabit/theme + Phase 16 Supabase proposals & revisions)
  ...(
    [
      [
        "list_themes",
        "List built-in and custom themes with filtering and pagination",
      ],
      ["get_theme", "Retrieve a theme by ID with accessibility summary"],
      [
        "get_active_theme",
        "Read active committed cloud appearance configuration",
      ],
      ["create_theme", "Propose creating a new validated custom theme"],
      ["update_theme", "Propose partial updates to an editable custom theme"],
      ["duplicate_theme", "Propose duplicating an existing theme or preset"],
      [
        "delete_theme",
        "Propose deleting a non-active or replaced custom theme",
      ],
      ["apply_theme", "Propose applying a theme or light/dark/system mode"],
      [
        "export_theme",
        "Export a theme in Rabit JSON, VS Code subset, or CSS variables",
      ],
      ["get_theme_tokens", "Inspect semantic token groups and current values"],
      ["update_theme_tokens", "Propose semantic color token updates"],
      [
        "generate_theme_palette",
        "Generate a deterministic palette without committing",
      ],
      [
        "get_token_dependencies",
        "Inspect contrast relationships across token pairs",
      ],
      [
        "reset_theme_tokens",
        "Propose resetting token overrides to base preset",
      ],
      ["list_fonts", "List installed Rabit font families and curated pairings"],
      [
        "get_typography_settings",
        "Inspect active font keys and per-role typography bounds",
      ],
      ["update_fonts", "Propose font family and ligature updates"],
      [
        "update_typography",
        "Propose typography scale, weight, and spacing updates",
      ],
      ["reset_typography", "Propose resetting typography roles to defaults"],
      [
        "get_workspace_appearance",
        "Inspect workspace layout, surfaces, and motion settings",
      ],
      [
        "update_workspace_appearance",
        "Propose workspace layout and spacing updates",
      ],
      [
        "update_surface_depth",
        "Propose Solid Bevel radius, border, and depth updates",
      ],
      [
        "update_motion_preferences",
        "Propose motion preset and animation intensity updates",
      ],
      [
        "reset_workspace_appearance",
        "Propose resetting workspace and surface overrides",
      ],
      ["validate_theme", "Validate theme JSON schema, bounds, and contrast"],
      [
        "check_theme_contrast",
        "Compute WCAG contrast ratios across semantic pairs",
      ],
      [
        "suggest_accessibility_fixes",
        "Generate deterministic minimal contrast fixes",
      ],
      [
        "get_accessibility_report",
        "Retrieve full theme contrast and severity report",
      ],
      [
        "create_theme_preview",
        "Create an isolated non-committed preview snapshot",
      ],
      [
        "get_theme_preview",
        "Retrieve a saved preview diff and contrast report",
      ],
      [
        "submit_theme_proposal",
        "Submit a pending theme proposal for user approval",
      ],
      [
        "get_theme_proposal_status",
        "Check status of a submitted change proposal",
      ],
      [
        "list_theme_revisions",
        "List paginated committed theme revision history",
      ],
      ["get_theme_revision", "Retrieve a historical theme revision snapshot"],
      [
        "compare_theme_revisions",
        "Compute semantic diff between two revisions",
      ],
      [
        "restore_theme_revision",
        "Propose restoring a prior revision as a new commit",
      ],
    ] as const
  ).map(([name, description]): PlannedCapabilityEntry => ({
    name,
    domain: "themes",
    kind: "tool",
    description,
    implemented: true,
  })),
  // Profile / Learning / Workspace / Practice / Community
  {
    name: "get_profile",
    domain: "profile",
    kind: "tool",
    description: "Read authenticated Rabit profile summary",
    implemented: true,
  },
  {
    name: "get_learning_progress",
    domain: "learning",
    kind: "tool",
    description: "Read learning progress",
    implemented: true,
  },
  {
    name: "list_bookmarks",
    domain: "workspace",
    kind: "tool",
    description: "List saved bookmarks",
    implemented: true,
  },
  {
    name: "list_challenges",
    domain: "practice",
    kind: "tool",
    description: "List practice challenges",
    implemented: false,
    reason: "Practice engine is scheduled for Phase 21.",
  },
  {
    name: "search_discussions",
    domain: "community",
    kind: "tool",
    description: "Search community discussions",
    implemented: false,
    reason: "Discussions are scheduled for Phase 17.",
  },
]

export class CapabilityRegistry {
  private readonly tools = new Map<string, RabitToolDefinition>()
  private readonly resources = new Map<string, RabitResourceDefinition>()
  private readonly templates = new Map<
    string,
    RabitResourceTemplateDefinition
  >()
  private readonly prompts = new Map<string, RabitPromptDefinition>()

  registerTool<TInput extends z.ZodTypeAny, TOutput extends z.ZodTypeAny>(
    tool: RabitToolDefinition<TInput, TOutput>,
  ): void {
    if (!/^[a-z][a-z0-9_]{1,63}$/.test(tool.name)) {
      throw new Error(
        `Invalid MCP tool name "${tool.name}" (expected snake_case)`,
      )
    }
    if (this.tools.has(tool.name)) {
      throw new Error(`Duplicate MCP tool registration: ${tool.name}`)
    }
    for (const scope of tool.policy.scopes) {
      if (!isScopeEnabled(scope)) {
        throw new Error(
          `Tool "${tool.name}" references disabled scope "${scope}"`,
        )
      }
    }
    this.tools.set(tool.name, tool as unknown as RabitToolDefinition)
  }

  registerResource(resource: RabitResourceDefinition): void {
    if (this.resources.has(resource.uri)) {
      throw new Error(`Duplicate MCP resource URI: ${resource.uri}`)
    }
    this.resources.set(resource.uri, resource)
  }

  registerResourceTemplate(template: RabitResourceTemplateDefinition): void {
    if (this.templates.has(template.uriTemplate)) {
      throw new Error(
        `Duplicate MCP resource template: ${template.uriTemplate}`,
      )
    }
    this.templates.set(template.uriTemplate, template)
  }

  registerPrompt<TArgs extends z.ZodTypeAny>(
    prompt: RabitPromptDefinition<TArgs>,
  ): void {
    if (this.prompts.has(prompt.name)) {
      throw new Error(`Duplicate MCP prompt: ${prompt.name}`)
    }
    this.prompts.set(prompt.name, prompt as unknown as RabitPromptDefinition)
  }

  getTools(onlyAvailable = true): RabitToolDefinition[] {
    const entries = [...this.tools.values()]
    return onlyAvailable
      ? entries.filter((t) => (t.available ? t.available() : true))
      : entries
  }

  getResources(onlyAvailable = true): RabitResourceDefinition[] {
    const entries = [...this.resources.values()]
    return onlyAvailable
      ? entries.filter((r) => (r.available ? r.available() : true))
      : entries
  }

  getResourceTemplates(
    onlyAvailable = true,
  ): RabitResourceTemplateDefinition[] {
    const entries = [...this.templates.values()]
    return onlyAvailable
      ? entries.filter((t) => (t.available ? t.available() : true))
      : entries
  }

  getPrompts(onlyAvailable = true): RabitPromptDefinition[] {
    const entries = [...this.prompts.values()]
    return onlyAvailable
      ? entries.filter((p) => (p.available ? p.available() : true))
      : entries
  }

  findTool(name: string): RabitToolDefinition | undefined {
    return this.tools.get(name)
  }
}

export function normalizeMcpError(
  error: unknown,
  requestId: string,
): { code: ErrorCode; message: string; status: number } {
  if (error instanceof McpPolicyError) {
    return {
      code: error.code,
      message: `${error.message} (request: ${requestId})`,
      status: error.status,
    }
  }
  if (error instanceof z.ZodError) {
    return {
      code: "VALIDATION_ERROR",
      message: `${error.issues[0]?.message ?? "Validation failed."} (request: ${requestId})`,
      status: 422,
    }
  }
  if (error instanceof Error && error.name === "ThemeValidationError") {
    return {
      code: "VALIDATION_ERROR",
      message: `${error.message} (request: ${requestId})`,
      status: 422,
    }
  }
  if (error instanceof Error && error.name === "AbortError") {
    return {
      code: "CANCELLED",
      message: `${appError("CANCELLED").message} (request: ${requestId})`,
      status: 499,
    }
  }
  if (error instanceof Error && error.message === "REQUEST_TIMEOUT") {
    return {
      code: "REQUEST_TIMEOUT",
      message: `${appError("REQUEST_TIMEOUT").message} (request: ${requestId})`,
      status: 504,
    }
  }
  return {
    code: "UNKNOWN_ERROR",
    message: `${appError("UNKNOWN_ERROR").message} (request: ${requestId})`,
    status: 500,
  }
}

/**
 * Reusable Phase 13 management contract describing registered server
 * metadata without exposing credentials or fake activity.
 */
export function getServerInformation(
  registry: CapabilityRegistry,
  endpoint: string,
) {
  const tools = registry.getTools(true)
  const staticResources = registry.getResources(true)
  const resourceTemplates = registry.getResourceTemplates(true)
  const prompts = registry.getPrompts(true)
  const enabledScopes = listEnabledScopes()

  return {
    productName: MCP_PRODUCT_NAME,
    name: MCP_SERVER_NAME,
    version: MCP_SERVER_VERSION,
    protocolVersion: MCP_PROTOCOL_REVISION,
    authorizationMethod: MCP_AUTH_MECHANISM,
    description: MCP_SERVER_DESCRIPTION,
    tagline: MCP_TAGLINE,
    endpoint,
    transport: ["streamable-http", "stdio"] as const,
    counts: {
      tools: tools.length,
      resources: staticResources.length,
      resourceTemplates: resourceTemplates.length,
      prompts: prompts.length,
      enabledScopes: enabledScopes.length,
      planned: plannedCapabilitiesManifest.filter((p) => !p.implemented).length,
    },
    tools: tools.map((tool) => ({
      name: tool.name,
      title: tool.title,
      description: tool.description,
      domain: tool.domain,
      visibility: tool.policy.visibility,
      scopes: tool.policy.scopes,
      operation: tool.policy.operation,
      annotations: tool.annotations,
      inputSchema: toCapabilityJsonSchema(tool.inputSchema),
      outputSchema: toCapabilityJsonSchema(tool.outputSchema),
    })),
    resources: [
      ...staticResources.map((r) => ({
        kind: "resource" as const,
        uri: r.uri,
        name: r.name,
        title: r.title,
        description: r.description,
        mimeType: r.mimeType,
        visibility: r.policy.visibility,
        scopes: r.policy.scopes,
      })),
      ...resourceTemplates.map((t) => ({
        kind: "template" as const,
        uri: t.uriTemplate,
        name: t.name,
        title: t.title,
        description: t.description,
        mimeType: t.mimeType,
        visibility: t.policy.visibility,
        scopes: t.policy.scopes,
      })),
    ],
    prompts: prompts.map((p) => {
      const schema = toCapabilityJsonSchema(p.argsSchema)
      const props =
        typeof schema.properties === "object" && schema.properties !== null
          ? (schema.properties as Record<string, Record<string, unknown>>)
          : {}
      const requiredList = Array.isArray(schema.required)
        ? (schema.required as string[])
        : []
      return {
        name: p.name,
        title: p.title,
        description: p.description,
        visibility: p.policy.visibility,
        scopes: p.policy.scopes,
        arguments: Object.entries(props).map(([name, def]) => ({
          name,
          required: requiredList.includes(name),
          description:
            typeof def?.description === "string" ? def.description : undefined,
        })),
        argsSchema: schema,
      }
    }),
    scopes: enabledScopes,
    allScopes: listSupportedScopes(),
    plannedCapabilities: plannedCapabilitiesManifest,
  }
}

export type McpClientId =
  "claude" | "cursor" | "vscode" | "chatgpt" | "antigravity" | "custom"

export interface McpClientGuide {
  id: McpClientId
  name: string
  category: string
  summary: string
  recommendedTransport: "streamable-http" | "stdio"
  supportedTransports: readonly ("streamable-http" | "stdio")[]
  oauthSupport: "oauth2_pkce" | "stdio_public_docs"
  verificationStatus: "verified_local_stdio" | "documented_oauth_http"
  supports: {
    tools: boolean
    resources: boolean
    prompts: boolean
  }
  prerequisites: readonly string[]
  steps: readonly string[]
  limitations: readonly string[]
  troubleshooting: readonly { code: string; guidance: string }[]
}

export const mcpClientCatalog: readonly McpClientGuide[] = [
  {
    id: "claude",
    name: "Claude",
    category: "Desktop & Web Assistant",
    summary:
      "Connect Claude via remote Streamable HTTP custom connector (OAuth 2.1) or local STDIO mode for repository docs.",
    recommendedTransport: "streamable-http",
    supportedTransports: ["streamable-http", "stdio"],
    oauthSupport: "oauth2_pkce",
    verificationStatus: "documented_oauth_http",
    supports: { tools: true, resources: true, prompts: true },
    prerequisites: [
      "A published HTTPS Rabit MCP endpoint (for remote connector) or built local rabit-mcp binary (for Claude Desktop STDIO).",
      "Google account + active TOTP authenticator in Rabit Security settings before approving OAuth access.",
    ],
    steps: [
      "Copy your configured Rabit MCP Streamable HTTP endpoint.",
      "In Claude Settings -> Connectors, add a custom MCP connector with that URL.",
      "Complete Google sign-in and TOTP verification on Rabit's OAuth consent screen and choose permitted scopes.",
      "For local offline docs only, add the rabit STDIO block to claude_desktop_config.json without any server secrets.",
    ],
    limitations: [
      "Remote OAuth connectors require a publicly reachable HTTPS endpoint (localhost is not reachable from Claude cloud).",
      "STDIO mode exposes documentation capabilities only and has no OAuth user session.",
    ],
    troubleshooting: [
      {
        code: "Authorization required (401)",
        guidance:
          "Ensure Supabase OAuth 2.1 dynamic registration is enabled and finish MFA consent at /oauth/consent.",
      },
      {
        code: "Origin or Host rejected (403 / 421)",
        guidance:
          "Verify MCP_ALLOWED_HOSTS includes the public hostname serving your MCP server.",
      },
    ],
  },
  {
    id: "cursor",
    name: "Cursor",
    category: "AI Code Editor",
    summary:
      "Configure Rabit in .cursor/mcp.json using Streamable HTTP with OAuth 2.1 discovery or local STDIO.",
    recommendedTransport: "streamable-http",
    supportedTransports: ["streamable-http", "stdio"],
    oauthSupport: "oauth2_pkce",
    verificationStatus: "documented_oauth_http",
    supports: { tools: true, resources: true, prompts: false },
    prerequisites: [
      "Cursor v0.48+ with MCP Streamable HTTP & OAuth PKCE support.",
      "Reachable Rabit MCP endpoint URL.",
    ],
    steps: [
      "Add the Rabit configuration entry to .cursor/mcp.json in your project or home directory.",
      "Restart or refresh MCP servers in Cursor Settings -> Features -> MCP.",
      "Follow Cursor's browser prompt to sign in to Rabit, verify TOTP, and authorize scopes.",
    ],
    limitations: [
      "Prompt templates (prompts/get) are not surfaced automatically in all Cursor releases.",
      "Never store Supabase service keys or bearer tokens manually inside .cursor/mcp.json.",
    ],
    troubleshooting: [
      {
        code: "Insufficient scope (403)",
        guidance:
          "Revoke and reauthorize Cursor if you need additional scopes beyond docs:read.",
      },
    ],
  },
  {
    id: "vscode",
    name: "VS Code",
    category: "Editor (Copilot MCP)",
    summary:
      'Register Rabit inside .vscode/mcp.json with type "http" for remote OAuth or "stdio" for workspace docs.',
    recommendedTransport: "streamable-http",
    supportedTransports: ["streamable-http", "stdio"],
    oauthSupport: "oauth2_pkce",
    verificationStatus: "documented_oauth_http",
    supports: { tools: true, resources: true, prompts: true },
    prerequisites: [
      "VS Code 1.99+ with MCP support enabled.",
      'Rabit MCP endpoint configured in .vscode/mcp.json under the "servers" key.',
    ],
    steps: [
      "Create or update .vscode/mcp.json in your repository using the Streamable HTTP snippet.",
      "Click Start above the rabit entry in .vscode/mcp.json.",
      "Approve the OAuth 2.1 browser consent prompt with Rabit MFA.",
    ],
    limitations: [
      'VS Code uses the top-level "servers" key rather than "mcpServers".',
    ],
    troubleshooting: [
      {
        code: "Client registration unsupported",
        guidance:
          "Ensure Supabase OAuth dynamic client registration remains enabled or register your client metadata.",
      },
    ],
  },
  {
    id: "antigravity",
    name: "Antigravity",
    category: "Agentic Workspace",
    summary:
      "Connect Antigravity using Streamable HTTP OAuth or direct STDIO binary for local docs.",
    recommendedTransport: "streamable-http",
    supportedTransports: ["streamable-http", "stdio"],
    oauthSupport: "oauth2_pkce",
    verificationStatus: "verified_local_stdio",
    supports: { tools: true, resources: true, prompts: true },
    prerequisites: [
      "Built rabit-mcp distribution (pnpm build:mcp) for STDIO, or live /mcp endpoint for HTTP.",
    ],
    steps: [
      "Open Antigravity MCP configuration (mcp_config.json).",
      "Add the rabit entry with serverUrl (for HTTP) or command/args (for local STDIO).",
      "Reload MCP servers and complete OAuth consent if using remote HTTP.",
    ],
    limitations: [
      "Local STDIO transport uses --stdio / --transport=stdio and only reads public published docs.",
    ],
    troubleshooting: [
      {
        code: "STDIO startup failed",
        guidance:
          "Run pnpm build:mcp first so apps/mcp/dist/index.js and docs-manifest.json exist.",
      },
    ],
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    category: "Web Assistant",
    summary:
      "Connect ChatGPT developer mode / custom MCP connector over public HTTPS Streamable HTTP with OAuth 2.1.",
    recommendedTransport: "streamable-http",
    supportedTransports: ["streamable-http"],
    oauthSupport: "oauth2_pkce",
    verificationStatus: "documented_oauth_http",
    supports: { tools: true, resources: false, prompts: false },
    prerequisites: [
      "ChatGPT workspace plan supporting custom remote MCP connectors with OAuth.",
      "Public HTTPS endpoint with RFC 9728 metadata reachable over the internet.",
    ],
    steps: [
      "Ensure Rabit MCP is deployed behind an HTTPS origin (not localhost).",
      "Add the /mcp endpoint in ChatGPT MCP Connector settings with OAuth authentication.",
      "Complete Google sign-in, Rabit MFA verification, and scope consent.",
    ],
    limitations: [
      "Does not support local STDIO transport or local loopback URLs.",
      "Primarily invokes MCP tools (search_docs, get_article, get_profile); resource/prompt UI varies by client release.",
    ],
    troubleshooting: [
      {
        code: "Endpoint unavailable",
        guidance:
          "Cloud assistants require a public TLS URL; local 127.0.0.1 endpoints cannot be called from OpenAI servers.",
      },
    ],
  },
  {
    id: "custom",
    name: "Custom MCP Client",
    category: "SDK / CLI / Agent",
    summary:
      "Connect any specification-compliant MCP 2025-11-25 client using @modelcontextprotocol/sdk, Inspector, or custom OAuth PKCE.",
    recommendedTransport: "streamable-http",
    supportedTransports: ["streamable-http", "stdio"],
    oauthSupport: "oauth2_pkce",
    verificationStatus: "verified_local_stdio",
    supports: { tools: true, resources: true, prompts: true },
    prerequisites: [
      "Support for Streamable HTTP (/mcp) + RFC 9728 Protected Resource Metadata (/.well-known/oauth-protected-resource) or STDIO.",
    ],
    steps: [
      "Fetch /.well-known/oauth-protected-resource to discover the Supabase authorization server and scopes.",
      "Execute OAuth 2.1 Authorization Code + PKCE (S256) flow with /oauth/consent.",
      "Send JSON-RPC requests to /mcp with Authorization: Bearer <token> or run STDIO via node apps/mcp/dist/index.js --stdio.",
    ],
    limitations: [
      "Direct JWT bearer tokens must satisfy Supabase issuer/audience and pass active grant lookup for protected tools.",
    ],
    troubleshooting: [
      {
        code: "429 Rate limited",
        guidance:
          "Respect Retry-After headers (public 60/min, authenticated read 120/min, write 20/min).",
      },
    ],
  },
]

export function getClientSetupGuide(clientId: string): McpClientGuide | null {
  return mcpClientCatalog.find((entry) => entry.id === clientId) ?? null
}
