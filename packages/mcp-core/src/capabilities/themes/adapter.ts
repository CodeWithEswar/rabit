import {
  buildProposalAnalysis,
  computeProposalDigest,
  defaultThemeId,
  preset,
  type AppearancePolicyMode,
  type CloudAppearanceSnapshot,
  type ProposalStatus,
  type RabitTheme,
  type ThemeChange,
  type ThemeChangeProposal,
  type ThemeRevisionRecord,
} from "@rabit/theme"
import { McpPolicyError, type ToolHandlerContext } from "../../contracts"

export interface UserThemeRecord {
  id: string
  name: string
  baseTheme: string
  schemaVersion: number
  configuration: RabitTheme
  revision: number
  createdAt: string
  updatedAt: string
}

export interface ConnectionAppearancePolicy {
  policyMode: AppearancePolicyMode
  allowThemeCreation: boolean
  allowFontChanges: boolean
  allowWorkspaceChanges: boolean
  allowDelete: boolean
}

export interface CreateProposalInput {
  userId: string
  grantId: string | null
  clientId: string
  clientName: string
  targetThemeId: string | null
  operation: string
  baseRevision: number
  changes: ThemeChange[]
  candidateConfiguration: RabitTheme
  candidatePreferences?: CloudAppearanceSnapshot | null
  changeDigest: string
  validation: ReturnType<typeof buildProposalAnalysis>["validation"]
  status: "preview" | "pending"
  idempotencyKey?: string | null
  expiresAt: string
}

export interface DirectApplyInput {
  userId: string
  clientId: string
  grantId: string | null
  targetThemeId: string | null
  operation: string
  baseRevision: number
  changes: ThemeChange[]
  candidateConfiguration: RabitTheme
  candidatePreferences?: CloudAppearanceSnapshot | null
  summary: string
}

export interface ThemeStudioDataAdapter {
  isConfigured(): boolean
  listUserThemes(userId: string): Promise<readonly UserThemeRecord[]>
  getUserTheme(userId: string, themeId: string): Promise<UserThemeRecord | null>
  listFavoriteThemeKeys(
    userId: string,
  ): Promise<{ builtin: readonly string[]; custom: readonly string[] }>
  getAppearancePreferences(
    userId: string,
  ): Promise<CloudAppearanceSnapshot | null>
  getConnectionPolicy(
    userId: string,
    clientId: string,
  ): Promise<ConnectionAppearancePolicy>
  countPendingProposals(userId: string, clientId: string): Promise<number>
  createProposal(input: CreateProposalInput): Promise<ThemeChangeProposal>
  getProposal(
    userId: string,
    proposalId: string,
  ): Promise<ThemeChangeProposal | null>
  listProposals(
    userId: string,
    status?: ProposalStatus,
  ): Promise<readonly ThemeChangeProposal[]>
  applyDirectChange?(
    input: DirectApplyInput,
  ): Promise<{ newRevision: number; themeId: string | null }>
  listRevisions(
    userId: string,
    options?: { themeId?: string; limit?: number; offset?: number },
  ): Promise<{ revisions: readonly ThemeRevisionRecord[]; total: number }>
  getRevision(
    userId: string,
    revisionIdOrNumber: string | number,
  ): Promise<ThemeRevisionRecord | null>
}

export function requireActor(
  adapter: ThemeStudioDataAdapter | undefined,
  ctx: ToolHandlerContext,
): {
  adapter: ThemeStudioDataAdapter
  userId: string
  clientId: string
  grantId: string | null
} {
  if (!adapter?.isConfigured()) {
    throw new McpPolicyError(
      "SERVICE_UNAVAILABLE",
      "Theme Studio cloud service is unavailable.",
      503,
    )
  }
  const userId = ctx.request.principal.userId
  if (!ctx.request.principal.authenticated || !userId) {
    throw new McpPolicyError(
      "UNAUTHENTICATED",
      "Authentication with an authorized OAuth 2.1 token is required.",
      401,
    )
  }
  return {
    adapter,
    userId,
    clientId: ctx.request.principal.clientId ?? "mcp-client",
    grantId: ctx.request.principal.grantId ?? null,
  }
}

export async function resolveTargetTheme(
  adapter: ThemeStudioDataAdapter,
  userId: string,
  requestedThemeId?: string | null,
): Promise<{
  theme: RabitTheme
  targetThemeId: string | null
  revision: number
  isBuiltIn: boolean
  preferences: CloudAppearanceSnapshot | null
}> {
  const prefs = await adapter.getAppearancePreferences(userId)

  if (requestedThemeId) {
    const builtIn = preset(requestedThemeId)
    if (builtIn) {
      return {
        theme: builtIn,
        targetThemeId: null,
        revision: prefs?.revision ?? 1,
        isBuiltIn: true,
        preferences: prefs,
      }
    }
    const custom = await adapter.getUserTheme(userId, requestedThemeId)
    if (!custom) {
      throw new McpPolicyError(
        "NOT_FOUND",
        `Theme ${requestedThemeId} was not found or belongs to another account.`,
        404,
      )
    }
    return {
      theme: custom.configuration,
      targetThemeId: custom.id,
      revision: custom.revision,
      isBuiltIn: false,
      preferences: prefs,
    }
  }

  if (prefs?.activeCustomThemeId) {
    const custom = await adapter.getUserTheme(userId, prefs.activeCustomThemeId)
    if (custom) {
      return {
        theme: custom.configuration,
        targetThemeId: custom.id,
        revision: custom.revision,
        isBuiltIn: false,
        preferences: prefs,
      }
    }
  }

  const key =
    prefs?.builtinThemeKey ??
    (prefs?.appearanceMode === "light"
      ? prefs.systemLightThemeKey
      : prefs?.systemDarkThemeKey) ??
    defaultThemeId("dark")
  const fallbackPreset = preset(key) ?? preset("rabit-black")!
  return {
    theme: fallbackPreset,
    targetThemeId: null,
    revision: prefs?.revision ?? 1,
    isBuiltIn: true,
    preferences: prefs,
  }
}

export async function submitPolicyControlledChange(params: {
  adapter: ThemeStudioDataAdapter
  ctx: ToolHandlerContext
  operation: string
  category: "theme" | "font" | "workspace" | "delete" | "apply" | "restore"
  beforeTheme: RabitTheme
  afterTheme: RabitTheme
  targetThemeId: string | null
  baseRevision: number
  expectedRevision?: number
  candidatePreferences?: CloudAppearanceSnapshot | null
  idempotencyKey?: string
  summary: string
}) {
  const { adapter, userId, clientId, grantId } = requireActor(
    params.adapter,
    params.ctx,
  )

  if (
    params.expectedRevision !== undefined &&
    params.expectedRevision !== params.baseRevision
  ) {
    throw new McpPolicyError(
      "CONFLICT",
      `Revision conflict: expected revision ${params.expectedRevision}, but current server revision is ${params.baseRevision}.`,
      409,
    )
  }

  const policy = await adapter.getConnectionPolicy(userId, clientId)
  if (policy.policyMode === "read_only") {
    throw new McpPolicyError(
      "FORBIDDEN",
      "This MCP connection is configured as Read-only for Theme Studio.",
      403,
    )
  }
  if (policy.policyMode === "preview_only") {
    throw new McpPolicyError(
      "FORBIDDEN",
      "This MCP connection is configured as Preview-only. Use create_theme_preview or update the policy in Rabit Studio.",
      403,
    )
  }
  if (params.category === "theme" && !policy.allowThemeCreation) {
    throw new McpPolicyError(
      "FORBIDDEN",
      "Theme creation and edits are disabled for this MCP connection policy.",
      403,
    )
  }
  if (params.category === "font" && !policy.allowFontChanges) {
    throw new McpPolicyError(
      "FORBIDDEN",
      "Typography mutations are disabled for this MCP connection policy.",
      403,
    )
  }
  if (params.category === "workspace" && !policy.allowWorkspaceChanges) {
    throw new McpPolicyError(
      "FORBIDDEN",
      "Workspace customization mutations are disabled for this MCP connection policy.",
      403,
    )
  }
  if (params.category === "delete" && !policy.allowDelete) {
    throw new McpPolicyError(
      "FORBIDDEN",
      "Theme deletion is disabled by your MCP appearance policy. Enable or delete manually in Rabit.",
      403,
    )
  }

  const pendingCount = await adapter.countPendingProposals(userId, clientId)
  if (pendingCount >= 25) {
    throw new McpPolicyError(
      "RATE_LIMITED",
      "Pending proposal limit (25) reached. Review existing proposals in Rabit Studio before submitting more.",
      429,
    )
  }

  const { changes, validation } = buildProposalAnalysis(
    params.beforeTheme,
    params.afterTheme,
  )
  const changeDigest = await computeProposalDigest({
    targetThemeId: params.targetThemeId,
    operation: params.operation,
    baseRevision: params.baseRevision,
    changes,
    candidateConfiguration: params.afterTheme,
  })

  const canAutoApply =
    policy.policyMode === "auto_low_risk" &&
    params.category !== "delete" &&
    params.category !== "restore" &&
    !validation.hasCriticalFailures &&
    Boolean(adapter.applyDirectChange)

  if (canAutoApply && adapter.applyDirectChange) {
    const applied = await adapter.applyDirectChange({
      userId,
      clientId,
      grantId,
      targetThemeId: params.targetThemeId,
      operation: params.operation,
      baseRevision: params.baseRevision,
      changes,
      candidateConfiguration: params.afterTheme,
      candidatePreferences: params.candidatePreferences,
      summary: params.summary,
    })
    return {
      status: "applied" as const,
      proposalId: null,
      themeId: applied.themeId,
      revision: applied.newRevision,
      operation: params.operation,
      changeCount: changes.length,
      requiresApproval: false,
      accessibility: {
        passingCount: validation.passingCount,
        failingCount: validation.failingCount,
        hasCriticalFailures: validation.hasCriticalFailures,
      },
      changes,
    }
  }

  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString()
  const proposal = await adapter.createProposal({
    userId,
    grantId,
    clientId,
    clientName: clientId,
    targetThemeId: params.targetThemeId,
    operation: params.operation,
    baseRevision: params.baseRevision,
    changes,
    candidateConfiguration: params.afterTheme,
    candidatePreferences: params.candidatePreferences,
    changeDigest,
    validation,
    status: "pending",
    idempotencyKey: params.idempotencyKey ?? null,
    expiresAt,
  })

  return {
    status: "pending_approval" as const,
    proposalId: proposal.id,
    themeId: proposal.targetThemeId,
    revision: params.baseRevision,
    operation: params.operation,
    changeCount: changes.length,
    requiresApproval: true,
    expiresAt: proposal.expiresAt,
    accessibility: {
      passingCount: validation.passingCount,
      failingCount: validation.failingCount,
      hasCriticalFailures: validation.hasCriticalFailures,
    },
    changes,
  }
}

export function createDiscoveryThemeAdapter(): ThemeStudioDataAdapter {
  return {
    isConfigured: () => true,
    listUserThemes: async () => [],
    getUserTheme: async () => null,
    listFavoriteThemeKeys: async () => ({ builtin: [], custom: [] }),
    getAppearancePreferences: async () => null,
    getConnectionPolicy: async () => ({
      policyMode: "review_required",
      allowThemeCreation: true,
      allowFontChanges: true,
      allowWorkspaceChanges: true,
      allowDelete: false,
    }),
    countPendingProposals: async () => 0,
    createProposal: async () => {
      throw new McpPolicyError("UNAUTHENTICATED", "Sign in required.", 401)
    },
    getProposal: async () => null,
    listProposals: async () => [],
    listRevisions: async () => ({ revisions: [], total: 0 }),
    getRevision: async () => null,
  }
}
