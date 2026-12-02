import {
  applyThemePatch,
  builtInThemes,
  defaultThemeId,
  editable,
  evaluateThemeAccessibility,
  exportThemeFormatted,
  preset,
  resolveTheme,
  themeTokenPatchSchema,
  validateThemeStrict,
} from "@rabit/theme"
import { z } from "zod"
import { McpPolicyError, type CapabilityRegistry } from "../../contracts"
import {
  requireActor,
  resolveTargetTheme,
  submitPolicyControlledChange,
  type ThemeStudioDataAdapter,
} from "./adapter"

const themeChangeOutputSchema = z.object({
  path: z.string(),
  group: z.string(),
  label: z.string(),
  operation: z.enum(["added", "updated", "removed"]),
  previousValue: z.unknown(),
  proposedValue: z.unknown(),
  valueType: z.enum(["color", "number", "boolean", "string", "font"]),
})

const changeSummaryOutput = z.object({
  status: z.enum(["pending_approval", "applied"]),
  proposalId: z.string().nullable(),
  themeId: z.string().nullable(),
  revision: z.number().int(),
  operation: z.string(),
  changeCount: z.number().int(),
  requiresApproval: z.boolean(),
  expiresAt: z.string().optional(),
  accessibility: z.object({
    passingCount: z.number().int(),
    failingCount: z.number().int(),
    hasCriticalFailures: z.boolean(),
  }),
  changes: z.array(themeChangeOutputSchema),
})

export function registerThemeManagementTools(
  registry: CapabilityRegistry,
  themeAdapter?: ThemeStudioDataAdapter,
): void {
  const isAvailable = () => Boolean(themeAdapter?.isConfigured())

  // 1. list_themes
  registry.registerTool({
    name: "list_themes",
    title: "List Available and Saved Themes",
    description:
      "List built-in Rabit presets and user-owned cloud custom themes with filtering and pagination.",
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
      source: z.enum(["all", "builtin", "custom"]).default("all"),
      appearance: z.enum(["all", "dark", "light"]).default("all"),
      collection: z.string().max(64).optional(),
      favoritesOnly: z.boolean().default(false),
      accessibilityOnly: z.boolean().default(false),
      query: z.string().max(80).optional(),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
    }),
    outputSchema: z.object({
      total: z.number().int(),
      limit: z.number().int(),
      offset: z.number().int(),
      themes: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          source: z.enum(["builtin", "custom"]),
          appearance: z.enum(["dark", "light"]),
          baseTheme: z.string(),
          schemaVersion: z.number().int(),
          revision: z.number().int(),
          active: z.boolean(),
          editable: z.boolean(),
          favorite: z.boolean(),
          updatedAt: z.string().nullable(),
        }),
      ),
    }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const [customThemes, favorites, prefs] = await Promise.all([
        adapter.listUserThemes(userId),
        adapter.listFavoriteThemeKeys(userId),
        adapter.getAppearancePreferences(userId),
      ])

      const favBuiltins = new Set(favorites.builtin)
      const favCustom = new Set(favorites.custom)
      const activeId =
        prefs?.activeCustomThemeId ??
        prefs?.builtinThemeKey ??
        (prefs?.appearanceMode === "light"
          ? prefs.systemLightThemeKey
          : prefs?.systemDarkThemeKey) ??
        "rabit-black"

      const items = [
        ...builtInThemes.map((item) => ({
          id: item.id,
          name: item.name,
          source: "builtin" as const,
          appearance: item.appearance,
          baseTheme: item.baseTheme,
          collection: item.collection,
          schemaVersion: item.version,
          revision: 1,
          active: item.id === activeId && !prefs?.activeCustomThemeId,
          editable: false,
          favorite: favBuiltins.has(item.id),
          updatedAt: null,
        })),
        ...customThemes.map((item) => ({
          id: item.id,
          name: item.name,
          source: "custom" as const,
          appearance: item.configuration.appearance,
          baseTheme: item.baseTheme,
          collection: "Custom",
          schemaVersion: item.schemaVersion,
          revision: item.revision,
          active: item.id === prefs?.activeCustomThemeId,
          editable: true,
          favorite: favCustom.has(item.id),
          updatedAt: item.updatedAt,
        })),
      ]

      const q = input.query?.trim().toLowerCase()
      const filtered = items.filter((item) => {
        if (input.source !== "all" && item.source !== input.source) return false
        if (input.appearance !== "all" && item.appearance !== input.appearance)
          return false
        if (input.favoritesOnly && !item.favorite) return false
        if (input.accessibilityOnly && item.collection !== "Accessibility") {
          return false
        }
        if (
          input.collection &&
          item.collection.toLowerCase() !== input.collection.toLowerCase()
        ) {
          return false
        }
        if (
          q &&
          !item.name.toLowerCase().includes(q) &&
          !item.id.toLowerCase().includes(q)
        ) {
          return false
        }
        return true
      })

      const sliced = filtered.slice(input.offset, input.offset + input.limit)
      return {
        total: filtered.length,
        limit: input.limit,
        offset: input.offset,
        themes: sliced.map((item) => ({
          id: item.id,
          name: item.name,
          source: item.source,
          appearance: item.appearance,
          baseTheme: item.baseTheme,
          schemaVersion: item.schemaVersion,
          revision: item.revision,
          active: item.active,
          editable: item.editable,
          favorite: item.favorite,
          updatedAt: item.updatedAt,
        })),
      }
    },
  })

  // 2. get_theme
  registry.registerTool({
    name: "get_theme",
    title: "Get Theme Configuration",
    description:
      "Retrieve an authorized built-in preset or user custom theme configuration, revision, editability, and live accessibility results.",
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
      themeId: z.string().min(1).max(80),
      includeAccessibility: z.boolean().default(true),
    }),
    outputSchema: z.object({
      id: z.string(),
      name: z.string(),
      source: z.enum(["builtin", "custom"]),
      schemaVersion: z.number().int(),
      revision: z.number().int(),
      editable: z.boolean(),
      configuration: z.record(z.string(), z.unknown()),
      tokenGroups: z.array(z.string()),
      accessibility: z.record(z.string(), z.unknown()).nullable(),
    }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const builtIn = preset(input.themeId)
      if (builtIn) {
        return {
          id: builtIn.id,
          name: builtIn.name,
          source: "builtin" as const,
          schemaVersion: builtIn.version,
          revision: 1,
          editable: false,
          configuration: builtIn as unknown as Record<string, unknown>,
          tokenGroups: [
            "colors",
            "fonts",
            "surfaces",
            "syntax",
            "motion",
            "layout",
          ],
          accessibility: input.includeAccessibility
            ? (evaluateThemeAccessibility(builtIn) as unknown as Record<
                string,
                unknown
              >)
            : null,
        }
      }

      const custom = await adapter.getUserTheme(userId, input.themeId)
      if (!custom) {
        throw new McpPolicyError("NOT_FOUND", "Theme not found.", 404)
      }

      return {
        id: custom.id,
        name: custom.name,
        source: "custom" as const,
        schemaVersion: custom.schemaVersion,
        revision: custom.revision,
        editable: true,
        configuration: custom.configuration as unknown as Record<
          string,
          unknown
        >,
        tokenGroups: [
          "colors",
          "fonts",
          "surfaces",
          "syntax",
          "motion",
          "layout",
        ],
        accessibility: input.includeAccessibility
          ? (evaluateThemeAccessibility(
              custom.configuration,
            ) as unknown as Record<string, unknown>)
          : null,
      }
    },
  })

  // 3. get_active_theme
  registry.registerTool({
    name: "get_active_theme",
    title: "Get Active Appearance Configuration",
    description:
      "Return committed cloud appearance preferences, resolved active theme configuration, typography, density, surface depth, and revision.",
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
    inputSchema: z.object({}),
    outputSchema: z.object({
      appearanceMode: z.string(),
      activeCustomThemeId: z.string().nullable(),
      builtinThemeKey: z.string().nullable(),
      systemLightThemeKey: z.string(),
      systemDarkThemeKey: z.string(),
      interfaceFontKey: z.string().nullable(),
      readingFontKey: z.string().nullable(),
      codeFontKey: z.string().nullable(),
      density: z.string(),
      surfaceDepth: z.number().nullable(),
      revision: z.number().int(),
      resolvedTheme: z.record(z.string(), z.unknown()),
      draftNotice: z.string(),
    }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId)
      const prefs = target.preferences
      const resolved = resolveTheme(target.theme)

      return {
        appearanceMode: prefs?.appearanceMode ?? target.theme.appearance,
        activeCustomThemeId: prefs?.activeCustomThemeId ?? null,
        builtinThemeKey:
          prefs?.builtinThemeKey ?? (target.isBuiltIn ? target.theme.id : null),
        systemLightThemeKey: prefs?.systemLightThemeKey ?? "rabit-white",
        systemDarkThemeKey: prefs?.systemDarkThemeKey ?? "rabit-black",
        interfaceFontKey: prefs?.interfaceFontKey ?? null,
        readingFontKey: prefs?.readingFontKey ?? null,
        codeFontKey: prefs?.codeFontKey ?? null,
        density: prefs?.density ?? resolved.layout?.density ?? "comfortable",
        surfaceDepth: resolved.surfaces?.depth ?? null,
        revision: prefs?.revision ?? 1,
        resolvedTheme: resolved as unknown as Record<string, unknown>,
        draftNotice:
          "Reflects authoritative committed cloud settings. Unsaved browser-local Theme Studio drafts remain isolated on the client.",
      }
    },
  })

  // 4. create_theme
  registry.registerTool({
    name: "create_theme",
    title: "Create Custom Theme",
    description:
      "Validate and propose creating a new custom theme based on an existing preset without automatically activating it.",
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
      name: z.string().trim().min(1).max(64),
      baseTheme: z.string().min(1).max(64).default("rabit-black"),
      appearance: z.enum(["dark", "light"]).optional(),
      overrides: themeTokenPatchSchema.optional(),
      idempotencyKey: z.string().max(128).optional(),
    }),
    outputSchema: changeSummaryOutput,
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const existing = await adapter.listUserThemes(userId)
      if (existing.length >= 80) {
        throw new McpPolicyError(
          "FORBIDDEN",
          "Maximum custom theme quota (80) reached.",
          403,
        )
      }
      const base =
        preset(input.baseTheme) ??
        preset(defaultThemeId(input.appearance ?? "dark"))!
      const draftBase = editable(base, input.name)
      const patched = input.overrides
        ? applyThemePatch(draftBase, {
            ...input.overrides,
            ...(input.appearance ? { appearance: input.appearance } : {}),
            name: input.name,
          })
        : validateThemeStrict({
            ...draftBase,
            ...(input.appearance ? { appearance: input.appearance } : {}),
            name: input.name,
          })

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "create_theme",
        category: "theme",
        beforeTheme: base,
        afterTheme: patched,
        targetThemeId: null,
        baseRevision:
          (await adapter.getAppearancePreferences(userId))?.revision ?? 1,
        idempotencyKey: input.idempotencyKey,
        summary: `Create custom theme "${input.name}" based on ${base.name}`,
      })
    },
  })

  // 5. update_theme
  registry.registerTool({
    name: "update_theme",
    title: "Update Custom Theme",
    description:
      "Propose partial validated updates to an existing editable user-owned custom theme with optimistic revision control.",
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
      themeId: z.string().min(1).max(80),
      expectedRevision: z.number().int().min(1),
      name: z.string().trim().min(1).max(64).optional(),
      overrides: themeTokenPatchSchema,
      idempotencyKey: z.string().max(128).optional(),
    }),
    outputSchema: changeSummaryOutput,
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      if (preset(input.themeId)) {
        throw new McpPolicyError(
          "FORBIDDEN",
          "Built-in presets are immutable. Duplicate the preset first using duplicate_theme.",
          403,
        )
      }
      const existing = await adapter.getUserTheme(userId, input.themeId)
      if (!existing) {
        throw new McpPolicyError("NOT_FOUND", "Custom theme not found.", 404)
      }
      const after = applyThemePatch(existing.configuration, {
        ...input.overrides,
        ...(input.name ? { name: input.name } : {}),
      })

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "update_theme",
        category: "theme",
        beforeTheme: existing.configuration,
        afterTheme: after,
        targetThemeId: existing.id,
        baseRevision: existing.revision,
        expectedRevision: input.expectedRevision,
        idempotencyKey: input.idempotencyKey,
        summary: `Update theme "${existing.name}"`,
      })
    },
  })

  // 6. duplicate_theme
  registry.registerTool({
    name: "duplicate_theme",
    title: "Duplicate Theme",
    description:
      "Propose duplicating an authorized preset or custom theme into a new editable custom theme.",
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
      sourceThemeId: z.string().min(1).max(80),
      newName: z.string().trim().min(1).max(64),
      idempotencyKey: z.string().max(128).optional(),
    }),
    outputSchema: changeSummaryOutput,
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const source = await resolveTargetTheme(
        adapter,
        userId,
        input.sourceThemeId,
      )
      const duplicated = validateThemeStrict(
        editable(source.theme, input.newName),
      )
      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "duplicate_theme",
        category: "theme",
        beforeTheme: source.theme,
        afterTheme: duplicated,
        targetThemeId: null,
        baseRevision: source.preferences?.revision ?? 1,
        idempotencyKey: input.idempotencyKey,
        summary: `Duplicate "${source.theme.name}" as "${input.newName}"`,
      })
    },
  })

  // 7. delete_theme
  registry.registerTool({
    name: "delete_theme",
    title: "Delete Custom Theme",
    description:
      "Propose deleting a custom theme. Requires explicit approval, rejects built-in presets, and requires replacementThemeId if deleting the currently active custom theme.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:delete"],
      operation: "write",
      verification: "fresh",
      confirmation: "required",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      themeId: z.string().min(1).max(80),
      expectedRevision: z.number().int().min(1),
      replacementThemeId: z.string().min(1).max(80).optional(),
    }),
    outputSchema: changeSummaryOutput,
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      if (preset(input.themeId)) {
        throw new McpPolicyError(
          "FORBIDDEN",
          "Built-in presets cannot be deleted.",
          403,
        )
      }
      const existing = await adapter.getUserTheme(userId, input.themeId)
      if (!existing) {
        throw new McpPolicyError("NOT_FOUND", "Custom theme not found.", 404)
      }
      const prefs = await adapter.getAppearancePreferences(userId)
      const isActive = prefs?.activeCustomThemeId === existing.id
      if (isActive && !input.replacementThemeId) {
        throw new McpPolicyError(
          "VALIDATION_ERROR",
          "Cannot delete the active custom theme without specifying replacementThemeId.",
          422,
        )
      }
      const fallbackPreset = input.replacementThemeId
        ? (await resolveTargetTheme(adapter, userId, input.replacementThemeId))
            .theme
        : preset(defaultThemeId(existing.configuration.appearance))!

      const nextPrefs =
        prefs && isActive
          ? {
              ...prefs,
              activeCustomThemeId: preset(input.replacementThemeId ?? "")
                ? null
                : (input.replacementThemeId ?? null),
              builtinThemeKey: preset(input.replacementThemeId ?? "")
                ? input.replacementThemeId!
                : null,
            }
          : prefs

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "delete_theme",
        category: "delete",
        beforeTheme: existing.configuration,
        afterTheme: fallbackPreset,
        targetThemeId: existing.id,
        baseRevision: existing.revision,
        expectedRevision: input.expectedRevision,
        candidatePreferences: nextPrefs,
        summary: `Delete custom theme "${existing.name}"`,
      })
    },
  })

  // 8. apply_theme
  registry.registerTool({
    name: "apply_theme",
    title: "Apply Active Theme & Appearance Mode",
    description:
      "Propose switching active cloud theme preset or custom theme and appearance mode (dark, light, system) without overwriting unrelated fonts.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["themes:apply"],
      operation: "write",
      verification: "recent",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      themeId: z.string().min(1).max(80).optional(),
      appearanceMode: z.enum(["dark", "light", "system"]).optional(),
      systemLightThemeKey: z.string().min(1).max(64).optional(),
      systemDarkThemeKey: z.string().min(1).max(64).optional(),
      expectedRevision: z.number().int().min(1).optional(),
    }),
    outputSchema: changeSummaryOutput,
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const current = await resolveTargetTheme(adapter, userId)
      const target = input.themeId
        ? await resolveTargetTheme(adapter, userId, input.themeId)
        : current
      const prefs = current.preferences ?? {
        appearanceMode: "dark" as const,
        activeCustomThemeId: null,
        builtinThemeKey: "rabit-black",
        systemLightThemeKey: "rabit-white",
        systemDarkThemeKey: "rabit-black",
        interfaceFontKey: null,
        readingFontKey: null,
        codeFontKey: null,
        density: "comfortable" as const,
        revision: 1,
      }

      const nextPrefs = {
        ...prefs,
        appearanceMode:
          input.appearanceMode ??
          (input.themeId ? target.theme.appearance : prefs.appearanceMode),
        activeCustomThemeId: target.targetThemeId,
        builtinThemeKey: target.isBuiltIn ? target.theme.id : null,
        systemLightThemeKey:
          input.systemLightThemeKey ?? prefs.systemLightThemeKey,
        systemDarkThemeKey:
          input.systemDarkThemeKey ?? prefs.systemDarkThemeKey,
      }

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "apply_theme",
        category: "apply",
        beforeTheme: current.theme,
        afterTheme: target.theme,
        targetThemeId: target.targetThemeId,
        baseRevision: prefs.revision,
        expectedRevision: input.expectedRevision,
        candidatePreferences: nextPrefs,
        summary: `Apply theme "${target.theme.name}" (${nextPrefs.appearanceMode})`,
      })
    },
  })

  // 9. export_theme
  registry.registerTool({
    name: "export_theme",
    title: "Export Theme Configuration",
    description:
      "Export a built-in or owned custom theme in Rabit JSON, supported VS Code subset, or CSS variables without exposing personal user metadata.",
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
      themeId: z.string().min(1).max(80).optional(),
      format: z
        .enum(["rabit_json", "vscode_subset", "css_variables"])
        .default("rabit_json"),
    }),
    outputSchema: z.object({
      themeId: z.string(),
      format: z.string(),
      content: z.string(),
      warnings: z.array(z.string()),
    }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      const exported = exportThemeFormatted(target.theme, input.format)
      return {
        themeId: target.theme.id,
        format: exported.format,
        content: exported.content,
        warnings: exported.warnings,
      }
    },
  })
}
