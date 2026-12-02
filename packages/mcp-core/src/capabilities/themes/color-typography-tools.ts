import {
  applyThemePatch,
  colorFormats,
  colorTokens,
  editable,
  fontCatalog,
  fontPairings,
  fontRoles,
  generateThemePaletteByIntention,
  getFontCatalogEntry,
  getTokenDependencies,
  paletteIntentions,
  preset,
  resolveTheme,
  tokenGroups,
  type ThemeColor,
} from "@rabit/theme"
import { z } from "zod"
import { McpPolicyError, type CapabilityRegistry } from "../../contracts"
import {
  requireActor,
  resolveTargetTheme,
  submitPolicyControlledChange,
  type ThemeStudioDataAdapter,
} from "./adapter"

export function registerColorAndTypographyTools(
  registry: CapabilityRegistry,
  themeAdapter?: ThemeStudioDataAdapter,
): void {
  const isAvailable = () => Boolean(themeAdapter?.isConfigured())

  // 10. get_theme_tokens
  registry.registerTool({
    name: "get_theme_tokens",
    title: "Get Semantic Theme Tokens",
    description:
      "Expose approved semantic token groups, CSS custom properties, value types, and active values.",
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
      group: z.string().max(48).optional(),
    }),
    outputSchema: z.object({
      themeId: z.string(),
      groups: z.record(
        z.string(),
        z.object({
          description: z.string(),
          valueType: z.string(),
          tokens: z.array(
            z.object({
              path: z.string(),
              label: z.string(),
              cssVar: z.string().nullable(),
              value: z.unknown(),
            }),
          ),
        }),
      ),
    }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      const resolved = resolveTheme(target.theme)
      const groupsOut: Record<
        string,
        {
          description: string
          valueType: string
          tokens: {
            path: string
            label: string
            cssVar: string | null
            value: unknown
          }[]
        }
      > = {}

      for (const [groupKey, def] of Object.entries(tokenGroups)) {
        if (input.group && groupKey !== input.group) continue
        groupsOut[groupKey] = {
          description: def.description,
          valueType: def.valueType,
          tokens: def.tokens.map((path) => {
            const [ns, key] = path.split(".")
            let label = path
            let cssVar: string | null = null
            let value: unknown = null
            if (ns === "colors" && key && Object.hasOwn(colorTokens, key)) {
              const info = colorTokens[key as ThemeColor]
              label = info[0]
              cssVar = info[1]
              value = resolved.colors?.[key as ThemeColor] ?? null
            } else if (ns === "syntax" && key) {
              cssVar = `--syntax-${key}`
              value =
                (
                  resolved.syntax as
                    Record<string, string | undefined> | undefined
                )?.[key] ?? null
            } else if (ns === "scrollbar" && key) {
              value =
                (resolved.scrollbar as Record<string, unknown> | undefined)?.[
                  key
                ] ?? null
            }
            return { path, label, cssVar, value }
          }),
        }
      }

      return { themeId: target.theme.id, groups: groupsOut }
    },
  })

  // 11. update_theme_tokens
  registry.registerTool({
    name: "update_theme_tokens",
    title: "Update Semantic Theme Tokens",
    description:
      "Validate and propose semantic color/syntax token overrides (HEX, RGB, HSL, or OKLCH) using optimistic revision control.",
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
      themeId: z.string().min(1).max(80).optional(),
      expectedRevision: z.number().int().min(1),
      tokens: z.record(z.string().min(1).max(96), z.string().max(120)),
      idempotencyKey: z.string().max(128).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      const normalizedPatch: Record<string, string> = {}
      for (const [k, v] of Object.entries(input.tokens)) {
        const path = k.includes(".") ? k : `colors.${k}`
        normalizedPatch[path] = v
      }
      const baseForEdit = target.isBuiltIn
        ? editable(target.theme, `${target.theme.name} Custom`)
        : target.theme
      const after = applyThemePatch(baseForEdit, normalizedPatch)

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "update_theme_tokens",
        category: "theme",
        beforeTheme: target.theme,
        afterTheme: after,
        targetThemeId: target.targetThemeId,
        baseRevision: target.revision,
        expectedRevision: input.expectedRevision,
        idempotencyKey: input.idempotencyKey,
        summary: `Update ${Object.keys(normalizedPatch).length} semantic tokens on "${baseForEdit.name}"`,
      })
    },
  })

  // 12. generate_theme_palette
  registry.registerTool({
    name: "generate_theme_palette",
    title: "Generate Deterministic Theme Palette",
    description:
      "Compute a deterministic color palette and surface preset for monochrome, graphite, oled, paper, high_contrast, low_glare, or custom_accent intentions without applying it.",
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
      intention: z.enum(paletteIntentions),
      appearance: z.enum(["dark", "light"]).optional(),
      seedColor: z.string().max(96).optional(),
      format: z.enum(colorFormats).default("hex"),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input) => {
      return generateThemePaletteByIntention(input) as unknown as Record<
        string,
        unknown
      >
    },
  })

  // 13. get_token_dependencies
  registry.registerTool({
    name: "get_token_dependencies",
    title: "Get Token Dependency Graph",
    description:
      "Inspect actual semantic contrast pairings (foreground against background, tooltip text, input, focus rings, code syntax) used for validation.",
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
      tokenPath: z.string().max(96).optional(),
    }),
    outputSchema: z.object({
      dependencies: z.array(z.record(z.string(), z.unknown())),
    }),
    handler: async (input) => ({
      dependencies: getTokenDependencies(input.tokenPath) as unknown as Record<
        string,
        unknown
      >[],
    }),
  })

  // 14. reset_theme_tokens
  registry.registerTool({
    name: "reset_theme_tokens",
    title: "Reset Theme Token Overrides",
    description:
      "Propose resetting specified color/syntax token overrides (or all overrides) back to the theme's base preset.",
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
      tokenPaths: z.array(z.string().max(96)).max(80).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const existing = await adapter.getUserTheme(userId, input.themeId)
      if (!existing) {
        throw new McpPolicyError("NOT_FOUND", "Custom theme not found.", 404)
      }
      const base = preset(existing.baseTheme) ?? preset("rabit-black")!
      let after = existing.configuration
      if (!input.tokenPaths || input.tokenPaths.length === 0) {
        after = {
          ...existing.configuration,
          colors: base.colors ? { ...base.colors } : undefined,
          syntax: base.syntax ? { ...base.syntax } : undefined,
        }
      } else {
        const patch: Record<string, null> = {}
        for (const p of input.tokenPaths) {
          patch[p.includes(".") ? p : `colors.${p}`] = null
        }
        after = applyThemePatch(existing.configuration, patch)
      }

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "reset_theme_tokens",
        category: "theme",
        beforeTheme: existing.configuration,
        afterTheme: after,
        targetThemeId: existing.id,
        baseRevision: existing.revision,
        expectedRevision: input.expectedRevision,
        summary: `Reset token overrides on "${existing.name}"`,
      })
    },
  })

  // 15. list_fonts
  registry.registerTool({
    name: "list_fonts",
    title: "List Installed Font Catalog & Pairings",
    description:
      "Return actual installed Rabit bundled and local fonts with categories, weights, variable capability, ligature support, and curated pairings.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["fonts:read"],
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
      category: z.enum(["all", "sans", "mono", "serif"]).default("all"),
      role: z.string().max(32).optional(),
      variableOnly: z.boolean().default(false),
      ligaturesOnly: z.boolean().default(false),
    }),
    outputSchema: z.object({
      fonts: z.array(z.record(z.string(), z.unknown())),
      pairings: z.array(
        z.object({
          name: z.string(),
          interface: z.string(),
          reading: z.string(),
          code: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const filtered = fontCatalog.filter((font) => {
        if (input.category !== "all" && font.category !== input.category)
          return false
        if (
          input.role &&
          !font.roles.includes(input.role as keyof typeof fontRoles)
        )
          return false
        if (input.variableOnly && !font.variable) return false
        if (input.ligaturesOnly && !font.ligatures) return false
        return true
      })

      return {
        fonts: filtered as unknown as Record<string, unknown>[],
        pairings: fontPairings.map(([name, iface, reading, code]) => ({
          name,
          interface: iface,
          reading,
          code,
        })),
      }
    },
  })

  // 16. get_typography_settings
  registry.registerTool({
    name: "get_typography_settings",
    title: "Get Active Typography Settings",
    description:
      "Inspect active cloud font keys and per-role font size, weight, line-height, letter-spacing, and ligature settings.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["fonts:read"],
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
    outputSchema: z.looseObject({}),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId)
      return {
        interfaceFontKey:
          target.preferences?.interfaceFontKey ??
          target.theme.fonts?.interface?.family ??
          "geist-sans",
        readingFontKey:
          target.preferences?.readingFontKey ??
          target.theme.fonts?.reading?.family ??
          "geist-sans",
        codeFontKey:
          target.preferences?.codeFontKey ??
          target.theme.fonts?.code?.family ??
          "geist-mono",
        roles: target.theme.fonts ?? {},
        roleBounds: Object.fromEntries(
          Object.entries(fontRoles).map(
            ([k, [label, minSize, maxSize, def]]) => [
              k,
              { label, minSize, maxSize, defaultSize: def },
            ],
          ),
        ),
        revision: target.preferences?.revision ?? 1,
      }
    },
  })

  // 17. update_fonts
  registry.registerTool({
    name: "update_fonts",
    title: "Update Font Families",
    description:
      "Propose changing interface, reading, heading, code, inline, or terminal font families using installed fonts from the Rabit Font Engine.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["fonts:write"],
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
      expectedRevision: z.number().int().min(1),
      themeId: z.string().min(1).max(80).optional(),
      interfaceFontKey: z.string().min(1).max(64).optional(),
      readingFontKey: z.string().min(1).max(64).optional(),
      headingFontKey: z.string().min(1).max(64).optional(),
      codeFontKey: z.string().min(1).max(64).optional(),
      inlineFontKey: z.string().min(1).max(64).optional(),
      terminalFontKey: z.string().min(1).max(64).optional(),
      ligatures: z.boolean().optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)

      const patch: Record<string, string | boolean> = {}
      const roleMapping = [
        ["interface", input.interfaceFontKey],
        ["reading", input.readingFontKey],
        ["heading", input.headingFontKey],
        ["code", input.codeFontKey],
        ["inline", input.inlineFontKey],
        ["terminal", input.terminalFontKey],
      ] as const

      for (const [role, fontId] of roleMapping) {
        if (!fontId) continue
        if (!getFontCatalogEntry(fontId)) {
          throw new McpPolicyError(
            "VALIDATION_ERROR",
            `Font "${fontId}" is not in the installed Rabit font registry.`,
            422,
          )
        }
        patch[`fonts.${role}.family`] = fontId
      }
      if (input.ligatures !== undefined) {
        patch["fonts.code.ligatures"] = input.ligatures
      }
      if (Object.keys(patch).length === 0) {
        throw new McpPolicyError(
          "VALIDATION_ERROR",
          "Specify at least one font role to update.",
          422,
        )
      }

      const baseForEdit = target.isBuiltIn
        ? editable(target.theme, `${target.theme.name} Custom`)
        : target.theme
      const after = applyThemePatch(baseForEdit, patch)
      const prefs = target.preferences ?? {
        appearanceMode: target.theme.appearance,
        activeCustomThemeId: target.targetThemeId,
        builtinThemeKey: target.isBuiltIn ? target.theme.id : null,
        systemLightThemeKey: "rabit-white",
        systemDarkThemeKey: "rabit-black",
        interfaceFontKey: null,
        readingFontKey: null,
        codeFontKey: null,
        density: "comfortable" as const,
        revision: 1,
      }

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "update_fonts",
        category: "font",
        beforeTheme: target.theme,
        afterTheme: after,
        targetThemeId: target.targetThemeId,
        baseRevision: target.targetThemeId ? target.revision : prefs.revision,
        expectedRevision: input.expectedRevision,
        candidatePreferences: {
          ...prefs,
          interfaceFontKey: input.interfaceFontKey ?? prefs.interfaceFontKey,
          readingFontKey: input.readingFontKey ?? prefs.readingFontKey,
          codeFontKey: input.codeFontKey ?? prefs.codeFontKey,
        },
        summary: `Update typography fonts (${Object.keys(patch).join(", ")})`,
      })
    },
  })

  // 18. update_typography
  registry.registerTool({
    name: "update_typography",
    title: "Update Typography Scale & Rhythm",
    description:
      "Propose updating font size, weight, line-height, letter-spacing, or ligatures within Font Engine bounds for a specific role.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["fonts:write"],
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
      expectedRevision: z.number().int().min(1),
      themeId: z.string().min(1).max(80).optional(),
      role: z.enum([
        "interface",
        "reading",
        "heading",
        "marketing",
        "code",
        "inline",
        "terminal",
        "metadata",
      ]),
      size: z.number().optional(),
      weight: z.number().min(100).max(900).optional(),
      lineHeight: z.number().min(1.2).max(2.2).optional(),
      letterSpacing: z.number().min(-1.2).max(2).optional(),
      ligatures: z.boolean().optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)

      const patch: Record<string, number | boolean> = {}
      if (input.size !== undefined)
        patch[`fonts.${input.role}.size`] = input.size
      if (input.weight !== undefined)
        patch[`fonts.${input.role}.weight`] = input.weight
      if (input.lineHeight !== undefined)
        patch[`fonts.${input.role}.lineHeight`] = input.lineHeight
      if (input.letterSpacing !== undefined)
        patch[`fonts.${input.role}.letterSpacing`] = input.letterSpacing
      if (input.ligatures !== undefined)
        patch[`fonts.${input.role}.ligatures`] = input.ligatures

      const baseForEdit = target.isBuiltIn
        ? editable(target.theme, `${target.theme.name} Custom`)
        : target.theme
      const after = applyThemePatch(baseForEdit, patch)

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "update_typography",
        category: "font",
        beforeTheme: target.theme,
        afterTheme: after,
        targetThemeId: target.targetThemeId,
        baseRevision: target.revision,
        expectedRevision: input.expectedRevision,
        summary: `Tune ${input.role} typography scale and spacing`,
      })
    },
  })

  // 19. reset_typography
  registry.registerTool({
    name: "reset_typography",
    title: "Reset Typography Settings",
    description:
      "Propose resetting custom typography overrides and cloud font keys back to Rabit Geist defaults.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["fonts:write"],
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
      expectedRevision: z.number().int().min(1),
      themeId: z.string().min(1).max(80).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      const after = { ...target.theme }
      delete after.fonts
      const prefs = target.preferences
      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "reset_typography",
        category: "font",
        beforeTheme: target.theme,
        afterTheme: after,
        targetThemeId: target.targetThemeId,
        baseRevision: target.revision,
        expectedRevision: input.expectedRevision,
        candidatePreferences: prefs
          ? {
              ...prefs,
              interfaceFontKey: null,
              readingFontKey: null,
              codeFontKey: null,
            }
          : null,
        summary: "Reset typography overrides to Rabit Geist defaults",
      })
    },
  })
}
