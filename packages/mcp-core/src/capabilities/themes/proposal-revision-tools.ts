import {
  applyThemePatch,
  buildProposalAnalysis,
  builtInThemes,
  colorTokens,
  computeProposalDigest,
  computeThemeDiff,
  editable,
  evaluateThemeAccessibility,
  fontCatalog,
  fontPairings,
  preset,
  resolveTheme,
  themeSchema,
  tokenGroups,
} from "@rabit/theme"
import { z } from "zod"
import { McpPolicyError, type CapabilityRegistry } from "../../contracts"
import {
  requireActor,
  resolveTargetTheme,
  submitPolicyControlledChange,
  type ThemeStudioDataAdapter,
} from "./adapter"

export function registerProposalRevisionResourcesAndPrompts(
  registry: CapabilityRegistry,
  themeAdapter?: ThemeStudioDataAdapter,
): void {
  const isAvailable = () => Boolean(themeAdapter?.isConfigured())

  // 29. create_theme_preview
  registry.registerTool({
    name: "create_theme_preview",
    title: "Create Isolated Theme Preview",
    description:
      "Generate and persist a temporary preview snapshot with semantic diffs and WCAG report without modifying committed appearance settings.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:write"],
      operation: "write",
      verification: "none",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      themeId: z.string().min(1).max(80).optional(),
      overrides: z.record(
        z.string().min(1).max(96),
        z.union([z.string().max(120), z.number(), z.boolean(), z.null()]),
      ),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId, clientId, grantId } = requireActor(
        themeAdapter,
        ctx,
      )
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      const baseForEdit = target.isBuiltIn
        ? editable(target.theme, `${target.theme.name} Preview`)
        : target.theme
      const candidate = applyThemePatch(baseForEdit, input.overrides)
      const { changes, validation } = buildProposalAnalysis(
        target.theme,
        candidate,
      )
      const changeDigest = await computeProposalDigest({
        targetThemeId: target.targetThemeId,
        operation: "theme_preview",
        baseRevision: target.revision,
        changes,
        candidateConfiguration: candidate,
      })
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()
      const preview = await adapter.createProposal({
        userId,
        grantId,
        clientId,
        clientName: clientId,
        targetThemeId: target.targetThemeId,
        operation: "theme_preview",
        baseRevision: target.revision,
        changes,
        candidateConfiguration: candidate,
        changeDigest,
        validation,
        status: "preview",
        expiresAt,
      })

      return {
        status: "preview_created",
        previewId: preview.id,
        targetThemeId: preview.targetThemeId,
        baseRevision: preview.baseRevision,
        changeCount: changes.length,
        changes,
        accessibility: {
          passingCount: validation.passingCount,
          failingCount: validation.failingCount,
          hasCriticalFailures: validation.hasCriticalFailures,
        },
        expiresAt: preview.expiresAt,
      }
    },
  })

  // 30. get_theme_preview
  registry.registerTool({
    name: "get_theme_preview",
    title: "Get Theme Preview Snapshot",
    description:
      "Retrieve an isolated theme preview configuration, semantic diff, and contrast report by previewId.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      previewId: z.uuid(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const preview = await adapter.getProposal(userId, input.previewId)
      if (!preview) {
        throw new McpPolicyError("NOT_FOUND", "Preview not found.", 404)
      }
      return preview as unknown as Record<string, unknown>
    },
  })

  // 31. submit_theme_proposal
  registry.registerTool({
    name: "submit_theme_proposal",
    title: "Submit Theme Change Proposal",
    description:
      "Promote a previewId or validated override patch into a formal user approval proposal in Rabit Theme Studio.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:write"],
      operation: "write",
      verification: "recent",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      previewId: z.uuid().optional(),
      themeId: z.string().min(1).max(80).optional(),
      expectedRevision: z.number().int().min(1).optional(),
      overrides: z
        .record(
          z.string().min(1).max(96),
          z.union([z.string().max(120), z.number(), z.boolean(), z.null()]),
        )
        .optional(),
      summary: z.string().trim().max(180).optional(),
      idempotencyKey: z.string().max(128).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)

      if (input.previewId) {
        const preview = await adapter.getProposal(userId, input.previewId)
        if (!preview || preview.status !== "preview") {
          throw new McpPolicyError(
            "NOT_FOUND",
            "Preview snapshot not found or already submitted.",
            404,
          )
        }
        const current = await resolveTargetTheme(
          adapter,
          userId,
          preview.targetThemeId,
        )
        return submitPolicyControlledChange({
          adapter,
          ctx,
          operation: "submit_theme_proposal",
          category: "theme",
          beforeTheme: current.theme,
          afterTheme: preview.candidateConfiguration,
          targetThemeId: preview.targetThemeId,
          baseRevision: current.revision,
          expectedRevision: input.expectedRevision ?? preview.baseRevision,
          idempotencyKey: input.idempotencyKey,
          summary: input.summary ?? "Apply reviewed preview changes",
        })
      }

      if (!input.overrides) {
        throw new McpPolicyError(
          "VALIDATION_ERROR",
          "Provide either previewId or overrides to submit a proposal.",
          422,
        )
      }
      const current = await resolveTargetTheme(adapter, userId, input.themeId)
      const baseForEdit = current.isBuiltIn
        ? editable(current.theme, `${current.theme.name} Custom`)
        : current.theme
      const after = applyThemePatch(baseForEdit, input.overrides)
      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "submit_theme_proposal",
        category: "theme",
        beforeTheme: current.theme,
        afterTheme: after,
        targetThemeId: current.targetThemeId,
        baseRevision: current.revision,
        expectedRevision: input.expectedRevision,
        idempotencyKey: input.idempotencyKey,
        summary: input.summary ?? `Propose edits to "${baseForEdit.name}"`,
      })
    },
  })

  // 32. get_theme_proposal_status
  registry.registerTool({
    name: "get_theme_proposal_status",
    title: "Get Theme Proposal Status",
    description:
      "Retrieve server-authoritative status (pending, approved, rejected, expired, conflicted, applied, failed) of an owned theme proposal.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      proposalId: z.uuid(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const proposal = await adapter.getProposal(userId, input.proposalId)
      if (!proposal) {
        throw new McpPolicyError("NOT_FOUND", "Proposal not found.", 404)
      }
      const isExpired =
        proposal.status === "pending" &&
        Date.parse(proposal.expiresAt) <= Date.now()

      return {
        proposalId: proposal.id,
        status: isExpired ? "expired" : proposal.status,
        operation: proposal.operation,
        targetThemeId: proposal.targetThemeId,
        baseRevision: proposal.baseRevision,
        changeCount: proposal.changes.length,
        createdAt: proposal.createdAt,
        expiresAt: proposal.expiresAt,
        approvedAt: proposal.approvedAt ?? null,
        appliedAt: proposal.appliedAt ?? null,
        rejectedAt: proposal.rejectedAt ?? null,
      }
    },
  })

  // 33. list_theme_revisions
  registry.registerTool({
    name: "list_theme_revisions",
    title: "List Theme Revision History",
    description:
      "Return paginated historical committed theme revisions owned by the authenticated user.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      themeId: z.uuid().optional(),
      limit: z.number().int().min(1).max(50).default(20),
      offset: z.number().int().min(0).default(0),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      return adapter.listRevisions(userId, input)
    },
  })

  // 34. get_theme_revision
  registry.registerTool({
    name: "get_theme_revision",
    title: "Get Theme Revision Snapshot",
    description:
      "Retrieve the validated configuration snapshot and change source metadata for a specific revision.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      revisionId: z.string().min(1).max(64),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const revNum = /^\d+$/.test(input.revisionId)
        ? Number(input.revisionId)
        : input.revisionId
      const rev = await adapter.getRevision(userId, revNum)
      if (!rev) {
        throw new McpPolicyError("NOT_FOUND", "Revision not found.", 404)
      }
      return rev as unknown as Record<string, unknown>
    },
  })

  // 35. compare_theme_revisions
  registry.registerTool({
    name: "compare_theme_revisions",
    title: "Compare Theme Revisions",
    description:
      "Compute normalized semantic diffs between two historical revisions (or compare one revision against the current committed configuration).",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      fromRevisionId: z.string().min(1).max(64),
      toRevisionId: z.string().min(1).max(64).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const fromKey = /^\d+$/.test(input.fromRevisionId)
        ? Number(input.fromRevisionId)
        : input.fromRevisionId
      const fromRev = await adapter.getRevision(userId, fromKey)
      if (!fromRev) {
        throw new McpPolicyError("NOT_FOUND", "Source revision not found.", 404)
      }

      const toTheme = input.toRevisionId
        ? (
            await adapter.getRevision(
              userId,
              /^\d+$/.test(input.toRevisionId)
                ? Number(input.toRevisionId)
                : input.toRevisionId,
            )
          )?.configuration
        : (await resolveTargetTheme(adapter, userId, fromRev.themeId)).theme

      if (!toTheme) {
        throw new McpPolicyError("NOT_FOUND", "Target revision not found.", 404)
      }

      const changes = computeThemeDiff(fromRev.configuration, toTheme)
      return {
        fromRevision: fromRev.revision,
        toRevision: input.toRevisionId ?? "current",
        changeCount: changes.length,
        changes,
      }
    },
  })

  // 36. restore_theme_revision
  registry.registerTool({
    name: "restore_theme_revision",
    title: "Restore Historical Theme Revision",
    description:
      "Propose restoring a previous theme revision as a brand-new forward commit (never rewriting history). Always requires user approval.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:write"],
      operation: "write",
      verification: "recent",
      confirmation: "required",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      revisionId: z.string().min(1).max(64),
      expectedRevision: z.number().int().min(1).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const revKey = /^\d+$/.test(input.revisionId)
        ? Number(input.revisionId)
        : input.revisionId
      const rev = await adapter.getRevision(userId, revKey)
      if (!rev) {
        throw new McpPolicyError("NOT_FOUND", "Revision not found.", 404)
      }
      const current = await resolveTargetTheme(adapter, userId, rev.themeId)

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "restore_theme_revision",
        category: "restore",
        beforeTheme: current.theme,
        afterTheme: rev.configuration,
        targetThemeId: rev.themeId,
        baseRevision: current.revision,
        expectedRevision: input.expectedRevision,
        summary: `Restore revision #${rev.revision} (${rev.changeSummary || "snapshot"})`,
      })
    },
  })

  // === MCP Resources & Templates (11) ===
  registry.registerResource({
    name: "theme_presets",
    uri: "rabit://themes/presets",
    title: "Built-in Rabit Theme Presets",
    description: "Catalog of all built-in Rabit and brand-inspired presets.",
    mimeType: "application/json",
    domain: "themes",
    policy: { visibility: "public", scopes: [], operation: "read" },
    read: async () => ({
      text: JSON.stringify(
        builtInThemes.map((t) => ({
          id: t.id,
          name: t.name,
          appearance: t.appearance,
          collection: t.collection,
          palette: t.palette,
        })),
        null,
        2,
      ),
    }),
  })

  registry.registerResource({
    name: "theme_schema",
    uri: "rabit://themes/schema",
    title: "Rabit Theme Schema (v1)",
    description: "Authoritative JSON Schema for rabit-theme-v1.",
    mimeType: "application/json",
    domain: "themes",
    policy: { visibility: "public", scopes: [], operation: "read" },
    read: async () => ({
      text: JSON.stringify(
        z.toJSONSchema(themeSchema, { unrepresentable: "any" }),
        null,
        2,
      ),
    }),
  })

  registry.registerResource({
    name: "theme_tokens",
    uri: "rabit://themes/tokens",
    title: "Semantic Theme Token Registry",
    description: "Semantic token groups, descriptions, and CSS variables.",
    mimeType: "application/json",
    domain: "themes",
    policy: { visibility: "public", scopes: [], operation: "read" },
    read: async () => ({
      text: JSON.stringify({ groups: tokenGroups, colorTokens }, null, 2),
    }),
  })

  registry.registerResource({
    name: "active_theme",
    uri: "rabit://themes/active",
    title: "Active Appearance Configuration",
    description: "Committed cloud Theme Studio preferences and resolved theme.",
    mimeType: "application/json",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const active = await resolveTargetTheme(adapter, userId)
      return {
        text: JSON.stringify(
          {
            preferences: active.preferences,
            theme: resolveTheme(active.theme),
          },
          null,
          2,
        ),
      }
    },
  })

  registry.registerResource({
    name: "appearance_preferences",
    uri: "rabit://appearance/preferences",
    title: "Appearance Mode & Theme Selection",
    description:
      "Committed appearance mode, light/dark mappings, and font keys.",
    mimeType: "application/json",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["appearance:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const prefs = await adapter.getAppearancePreferences(userId)
      if (!prefs) {
        throw new McpPolicyError(
          "NOT_FOUND",
          "Appearance preferences not found.",
          404,
        )
      }
      return { text: JSON.stringify(prefs, null, 2) }
    },
  })

  registry.registerResource({
    name: "appearance_workspace",
    uri: "rabit://appearance/workspace",
    title: "Workspace Layout & Solid Bevel Settings",
    description:
      "Active workspace dimensions, surface bevel depth, and motion settings.",
    mimeType: "application/json",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["appearance:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId)
      const resolved = resolveTheme(target.theme)
      return {
        text: JSON.stringify(
          {
            surfaces: resolved.surfaces ?? {},
            layout: resolved.layout ?? {},
            motion: resolved.motion ?? {},
            scrollbar: resolved.scrollbar ?? {},
          },
          null,
          2,
        ),
      }
    },
  })

  registry.registerResource({
    name: "fonts_catalog",
    uri: "rabit://fonts/catalog",
    title: "Rabit Installed Font Catalog",
    description: "Available bundled & local fonts and pairings.",
    mimeType: "application/json",
    domain: "themes",
    policy: { visibility: "public", scopes: [], operation: "read" },
    read: async () => ({
      text: JSON.stringify(
        { fonts: fontCatalog, pairings: fontPairings },
        null,
        2,
      ),
    }),
  })

  registry.registerResource({
    name: "fonts_active",
    uri: "rabit://fonts/active",
    title: "Active Typography Configuration",
    description: "Active interface, reading, and code font selections.",
    mimeType: "application/json",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["fonts:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId)
      return {
        text: JSON.stringify(
          {
            interfaceFontKey: target.preferences?.interfaceFontKey ?? null,
            readingFontKey: target.preferences?.readingFontKey ?? null,
            codeFontKey: target.preferences?.codeFontKey ?? null,
            fonts: target.theme.fonts ?? {},
          },
          null,
          2,
        ),
      }
    },
  })

  registry.registerResource({
    name: "appearance_accessibility",
    uri: "rabit://appearance/accessibility",
    title: "Active Theme Accessibility Report",
    description: "Calculated WCAG contrast ratios for the active theme.",
    mimeType: "application/json",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId)
      return {
        text: JSON.stringify(evaluateThemeAccessibility(target.theme), null, 2),
      }
    },
  })

  registry.registerResourceTemplate({
    name: "theme_by_id",
    uriTemplate: "rabit://themes/{themeId}",
    title: "Theme Configuration by ID",
    description: "Authorized built-in preset or user-owned custom theme.",
    mimeType: "application/json",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (_uri, variables, ctx) => {
      const rawId = Array.isArray(variables.themeId)
        ? variables.themeId[0]
        : variables.themeId
      if (!rawId) {
        throw new McpPolicyError("VALIDATION_ERROR", "Missing themeId.", 422)
      }
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const p = preset(rawId)
      if (p) return { text: JSON.stringify(p, null, 2) }
      const custom = await adapter.getUserTheme(userId, rawId)
      if (!custom) {
        throw new McpPolicyError("NOT_FOUND", "Theme not found.", 404)
      }
      return { text: JSON.stringify(custom, null, 2) }
    },
  })

  registry.registerResourceTemplate({
    name: "theme_revision_by_id",
    uriTemplate: "rabit://themes/revisions/{revisionId}",
    title: "Theme Revision Snapshot",
    description: "Owned historical theme revision snapshot.",
    mimeType: "application/json",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (_uri, variables, ctx) => {
      const rawRev = Array.isArray(variables.revisionId)
        ? variables.revisionId[0]
        : variables.revisionId
      if (!rawRev) {
        throw new McpPolicyError("VALIDATION_ERROR", "Missing revisionId.", 422)
      }
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const rev = await adapter.getRevision(
        userId,
        /^\d+$/.test(rawRev) ? Number(rawRev) : rawRev,
      )
      if (!rev) {
        throw new McpPolicyError("NOT_FOUND", "Revision not found.", 404)
      }
      return { text: JSON.stringify(rev, null, 2) }
    },
  })

  // === MCP Prompts (8) ===
  const promptDefs = [
    [
      "customize_theme",
      "Customize Rabit Workspace Theme",
      "Guide inspecting the active theme, generating bounded overrides, checking WCAG contrast, and submitting a proposal for user approval.",
      z.object({ goal: z.string().max(300) }),
      (args: { goal: string }) =>
        `Goal: "${args.goal}". First call get_active_theme and get_theme_tokens to inspect committed appearance state (without assuming unsaved browser drafts). Then generate candidate tokens via generate_theme_palette or prepare valid patch keys, validate contrast with check_theme_contrast, and call create_theme_preview or submit_theme_proposal so the user can review and approve changes in Rabit.`,
    ],
    [
      "create_monochrome_theme",
      "Create Monochrome Theme",
      "Create a monochrome theme inspired by clean developer workspaces using Rabit's semantic tokens.",
      z.object({
        name: z.string().max(64).default("Monochrome Studio"),
        appearance: z.enum(["dark", "light"]).default("dark"),
      }),
      (args: { name: string; appearance: "dark" | "light" }) =>
        `Call generate_theme_palette with intention="graphite" or "monochrome" and appearance="${args.appearance}". Verify all contrast pairs pass, then call create_theme with name="${args.name}" to propose creating the theme for user approval.`,
    ],
    [
      "create_reading_theme",
      "Create Documentation Reading Theme",
      "Optimize documentation typography, paper/low-glare colors, and reading line length.",
      z.object({ appearance: z.enum(["light", "dark"]).default("light") }),
      (args: { appearance: "light" | "dark" }) =>
        `Inspect available serif & humanist sans fonts with list_fonts, generate a "${args.appearance === "light" ? "paper" : "low_glare"}" palette with generate_theme_palette, verify readability with check_theme_contrast, and propose typography updates via update_fonts / update_typography.`,
    ],
    [
      "create_oled_theme",
      "Create OLED Black Theme",
      "Build a true-black OLED workspace theme paired with a supported monospace font.",
      z.object({ codeFont: z.string().max(64).default("jetbrains-mono") }),
      (args: { codeFont: string }) =>
        `Verify "${args.codeFont}" exists via list_fonts, generate an "oled" palette via generate_theme_palette, check contrast with check_theme_contrast, and submit a proposal using create_theme / update_fonts.`,
    ],
    [
      "improve_theme_accessibility",
      "Improve Theme Accessibility",
      "Audit the current theme contrast ratios and propose minimal identity-preserving fixes.",
      z.object({ themeId: z.string().max(80).optional() }),
      (args: { themeId?: string }) =>
        `Call get_accessibility_report${args.themeId ? ` for themeId="${args.themeId}"` : ""} and suggest_accessibility_fixes. Present exact failing contrast pairs and propose ONLY the minimal fixes via update_theme_tokens.`,
    ],
    [
      "customize_workspace",
      "Customize Workspace Depth & Layout",
      "Tune Solid Bevel surface depth, corner radius, sidebar width, and density safely.",
      z.object({ target: z.string().max(240) }),
      (args: { target: string }) =>
        `Inspect current values using get_workspace_appearance. Propose bounded edits matching "${args.target}" via update_surface_depth, update_workspace_appearance, or update_motion_preferences.`,
    ],
    [
      "optimize_typography",
      "Optimize Reading & Code Typography",
      "Select verified Rabit font pairings and comfortable reading rhythm.",
      z.object({ preference: z.string().max(240).optional() }),
      (args: { preference?: string }) =>
        `Inspect list_fonts and get_typography_settings, then propose font family and sizing updates using update_fonts and update_typography${args.preference ? ` focused on "${args.preference}"` : ""}.`,
    ],
    [
      "compare_themes",
      "Compare Themes or Revisions",
      "Compare committed revisions or built-in/custom themes semantically.",
      z.object({
        fromRevisionId: z.string().max(64),
        toRevisionId: z.string().max(64).optional(),
      }),
      (args: { fromRevisionId: string; toRevisionId?: string }) =>
        `Call compare_theme_revisions with fromRevisionId="${args.fromRevisionId}"${args.toRevisionId ? ` and toRevisionId="${args.toRevisionId}"` : ""} and summarize the exact semantic token diffs.`,
    ],
  ] as const

  for (const [name, title, description, argsSchema, buildText] of promptDefs) {
    registry.registerPrompt({
      name,
      title,
      description,
      domain: "themes",
      argsSchema,
      policy: {
        visibility: "public",
        scopes: [],
        operation: "read",
      },
      build: async (args) => ({
        description,
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: buildText(args as never),
            },
          },
        ],
      }),
    })
  }
}
