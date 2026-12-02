import {
  applyThemePatch,
  editable,
  evaluateThemeAccessibility,
  preset,
  resolveTheme,
  suggestAccessibilityFixes,
  validateThemeStrict,
} from "@rabit/theme"
import { z } from "zod"
import { type CapabilityRegistry } from "../../contracts"
import {
  requireActor,
  resolveTargetTheme,
  submitPolicyControlledChange,
  type ThemeStudioDataAdapter,
} from "./adapter"

export function registerWorkspaceAndAccessibilityTools(
  registry: CapabilityRegistry,
  themeAdapter?: ThemeStudioDataAdapter,
): void {
  const isAvailable = () => Boolean(themeAdapter?.isConfigured())

  // 20. get_workspace_appearance
  registry.registerTool({
    name: "get_workspace_appearance",
    title: "Get Workspace Appearance Settings",
    description:
      "Inspect active Solid Bevel surface depth, corner radius, border width, density, layout widths, scrollbar, backgrounds, and motion preferences.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["appearance:read"],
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
      const resolved = resolveTheme(target.theme)
      return {
        themeId: target.theme.id,
        revision: target.revision,
        density:
          target.preferences?.density ??
          resolved.layout?.density ??
          "comfortable",
        surfaces: resolved.surfaces ?? {},
        layout: resolved.layout ?? {},
        scrollbar: resolved.scrollbar ?? {},
        backgrounds: resolved.backgrounds ?? {},
        motion: resolved.motion ?? {},
        safetyBounds: {
          minSidebarWidth: 200,
          maxSidebarWidth: 360,
          minReadingWidth: 560,
          maxReadingWidth: 1120,
          minTouchTargetPx: 44,
        },
      }
    },
  })

  // 21. update_workspace_appearance
  registry.registerTool({
    name: "update_workspace_appearance",
    title: "Update Workspace Layout & Density",
    description:
      "Propose bounded workspace layout updates (density, sidebarWidth, readingWidth, tocWidth, padding) while protecting touch targets and mandatory security UI.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["appearance:write"],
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
      density: z.enum(["compact", "comfortable", "spacious"]).optional(),
      sidebarWidth: z.number().min(200).max(360).optional(),
      readingWidth: z.number().min(560).max(1120).optional(),
      tocWidth: z.number().min(155).max(290).optional(),
      paragraphSpacing: z.number().min(0.5).max(2).optional(),
      codePadding: z.number().min(8).max(28).optional(),
      cardPadding: z.number().min(10).max(30).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      const patch: Record<string, string | number> = {}
      if (input.density !== undefined) patch["layout.density"] = input.density
      if (input.sidebarWidth !== undefined)
        patch["layout.sidebarWidth"] = input.sidebarWidth
      if (input.readingWidth !== undefined)
        patch["layout.readingWidth"] = input.readingWidth
      if (input.tocWidth !== undefined)
        patch["layout.tocWidth"] = input.tocWidth
      if (input.paragraphSpacing !== undefined)
        patch["layout.paragraphSpacing"] = input.paragraphSpacing
      if (input.codePadding !== undefined)
        patch["layout.codePadding"] = input.codePadding
      if (input.cardPadding !== undefined)
        patch["layout.cardPadding"] = input.cardPadding

      const baseForEdit = target.isBuiltIn
        ? editable(target.theme, `${target.theme.name} Custom`)
        : target.theme
      const after = applyThemePatch(baseForEdit, patch)
      const prefs = target.preferences

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "update_workspace_appearance",
        category: "workspace",
        beforeTheme: target.theme,
        afterTheme: after,
        targetThemeId: target.targetThemeId,
        baseRevision: target.revision,
        expectedRevision: input.expectedRevision,
        candidatePreferences: prefs
          ? { ...prefs, density: input.density ?? prefs.density }
          : null,
        summary: "Update workspace layout dimensions and density",
      })
    },
  })

  // 22. update_surface_depth
  registry.registerTool({
    name: "update_surface_depth",
    title: "Update Solid Bevel Surface Depth",
    description:
      "Propose updating Solid Bevel radius, borderWidth, bevelIntensity, and shadow depth within validated bounds.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["appearance:write"],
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
      radius: z.number().min(0).max(24).optional(),
      borderWidth: z.number().min(0).max(3).optional(),
      bevelIntensity: z.number().min(0).max(1).optional(),
      depth: z.number().min(0).max(1).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      const patch: Record<string, number> = {}
      if (input.radius !== undefined) patch["surfaces.radius"] = input.radius
      if (input.borderWidth !== undefined)
        patch["surfaces.borderWidth"] = input.borderWidth
      if (input.bevelIntensity !== undefined)
        patch["surfaces.bevelIntensity"] = input.bevelIntensity
      if (input.depth !== undefined) patch["surfaces.depth"] = input.depth

      const baseForEdit = target.isBuiltIn
        ? editable(target.theme, `${target.theme.name} Custom`)
        : target.theme
      const after = applyThemePatch(baseForEdit, patch)

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "update_surface_depth",
        category: "workspace",
        beforeTheme: target.theme,
        afterTheme: after,
        targetThemeId: target.targetThemeId,
        baseRevision: target.revision,
        expectedRevision: input.expectedRevision,
        summary: "Adjust Solid Bevel surface depth and radius",
      })
    },
  })

  // 23. update_motion_preferences
  registry.registerTool({
    name: "update_motion_preferences",
    title: "Update Motion Preferences",
    description:
      "Propose updating motion preset, duration, background animation, or particle motion while respecting OS reduced-motion overrides.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["appearance:write"],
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
      preset: z
        .enum([
          "system",
          "reduced",
          "subtle",
          "standard",
          "expressive",
          "disabled",
        ])
        .optional(),
      duration: z.number().min(80).max(380).optional(),
      reveal: z.number().min(100).max(900).optional(),
      background: z.boolean().optional(),
      particles: z.boolean().optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      const patch: Record<string, string | number | boolean> = {}
      if (input.preset !== undefined) patch["motion.preset"] = input.preset
      if (input.duration !== undefined)
        patch["motion.duration"] = input.duration
      if (input.reveal !== undefined) patch["motion.reveal"] = input.reveal
      if (input.background !== undefined)
        patch["motion.background"] = input.background
      if (input.particles !== undefined)
        patch["motion.particles"] = input.particles

      const baseForEdit = target.isBuiltIn
        ? editable(target.theme, `${target.theme.name} Custom`)
        : target.theme
      const after = applyThemePatch(baseForEdit, patch)

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "update_motion_preferences",
        category: "workspace",
        beforeTheme: target.theme,
        afterTheme: after,
        targetThemeId: target.targetThemeId,
        baseRevision: target.revision,
        expectedRevision: input.expectedRevision,
        summary: "Update workspace motion and decorative animation preferences",
      })
    },
  })

  // 24. reset_workspace_appearance
  registry.registerTool({
    name: "reset_workspace_appearance",
    title: "Reset Workspace Appearance",
    description:
      "Propose resetting surface bevel, workspace layout, scrollbar, and motion overrides to base preset defaults.",
    domain: "themes",
    policy: {
      visibility: "authenticated",
      scopes: ["appearance:write"],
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
      const base = preset(target.theme.baseTheme) ?? target.theme
      const after = {
        ...target.theme,
        surfaces: base.surfaces,
        layout: base.layout,
        motion: base.motion,
        scrollbar: base.scrollbar,
      }

      return submitPolicyControlledChange({
        adapter,
        ctx,
        operation: "reset_workspace_appearance",
        category: "workspace",
        beforeTheme: target.theme,
        afterTheme: after,
        targetThemeId: target.targetThemeId,
        baseRevision: target.revision,
        expectedRevision: input.expectedRevision,
        summary: "Reset workspace layout, surfaces, and motion defaults",
      })
    },
  })

  // 25. validate_theme
  registry.registerTool({
    name: "validate_theme",
    title: "Validate Theme Configuration",
    description:
      "Run strict Zod schema validation, token allowlist checks, workspace safety bounds, and contrast evaluation.",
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
      configuration: z.record(z.string(), z.unknown()).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const candidate = input.configuration
        ? validateThemeStrict(input.configuration)
        : (await resolveTargetTheme(adapter, userId, input.themeId)).theme
      const accessibility = evaluateThemeAccessibility(candidate)
      return {
        valid: true,
        themeId: candidate.id,
        accessibilitySummary: {
          passingCount: accessibility.passingCount,
          failingCount: accessibility.failingCount,
          hasCriticalFailures: accessibility.hasCriticalFailures,
        },
        report: accessibility,
      }
    },
  })

  // 26. check_theme_contrast
  registry.registerTool({
    name: "check_theme_contrast",
    title: "Check WCAG Theme Contrast",
    description:
      "Calculate real WCAG 2.1 luminance contrast ratios for semantic token pairs against composited surfaces.",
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
      enhanced: z.boolean().default(false),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      return evaluateThemeAccessibility(target.theme, {
        targetMultiplier: input.enhanced ? 1.55 : 1,
      }) as unknown as Record<string, unknown>
    },
  })

  // 27. suggest_accessibility_fixes
  registry.registerTool({
    name: "suggest_accessibility_fixes",
    title: "Suggest Deterministic Accessibility Fixes",
    description:
      "Compute minimal OKLCH lightness adjustments for failing contrast pairs while preserving theme identity. Returns proposed fixes without auto-applying.",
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
      enhanced: z.boolean().default(false),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      return suggestAccessibilityFixes(target.theme, {
        targetMultiplier: input.enhanced ? 1.55 : 1,
      }) as unknown as Record<string, unknown>
    },
  })

  // 28. get_accessibility_report
  registry.registerTool({
    name: "get_accessibility_report",
    title: "Get Full Accessibility Report",
    description:
      "Return the complete calculated accessibility report with pair ratios, thresholds, severities, and suggested fixes.",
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
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireActor(themeAdapter, ctx)
      const target = await resolveTargetTheme(adapter, userId, input.themeId)
      return evaluateThemeAccessibility(target.theme) as unknown as Record<
        string,
        unknown
      >
    },
  })
}
