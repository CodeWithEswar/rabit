import { z } from "zod"
import { colorTokens, diagramTokens, fontRoles, syntaxScopes } from "./contract"
import { computeThemeDiff, type ThemeChange } from "./diff"
import {
  evaluateThemeAccessibility,
  type ThemeAccessibilityReport,
} from "./accessibility"
import { getFontCatalogEntry } from "./font-catalog"
import { exportableTheme } from "./presets"
import { resolveStyles } from "./resolver"
import {
  keys,
  normalizeColor,
  themeJson,
  themeSchema,
  validateTheme,
  type RabitTheme,
} from "./schema"

export const appearancePolicyModes = [
  "read_only",
  "preview_only",
  "review_required",
  "auto_low_risk",
] as const

export type AppearancePolicyMode = (typeof appearancePolicyModes)[number]

export const proposalStatuses = [
  "preview",
  "pending",
  "approved",
  "rejected",
  "expired",
  "conflicted",
  "applied",
  "failed",
] as const

export type ProposalStatus = (typeof proposalStatuses)[number]

export const revisionSources = [
  "manual_editor",
  "mcp_client",
  "theme_import",
  "revision_restore",
  "system_migration",
] as const

export type RevisionSource = (typeof revisionSources)[number]

export interface ThemeChangeProposal {
  id: string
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
  validation: ThemeAccessibilityReport
  status: ProposalStatus
  createdAt: string
  expiresAt: string
  approvedAt?: string | null
  appliedAt?: string | null
  rejectedAt?: string | null
}

export interface CloudAppearanceSnapshot {
  appearanceMode: "dark" | "light" | "system"
  activeCustomThemeId: string | null
  builtinThemeKey: string | null
  systemLightThemeKey: string
  systemDarkThemeKey: string
  interfaceFontKey: string | null
  readingFontKey: string | null
  codeFontKey: string | null
  density: "compact" | "comfortable" | "spacious"
  revision: number
}

export interface ThemeRevisionRecord {
  id: string
  userId: string
  themeId: string | null
  targetKey: string
  revision: number
  parentRevision: number | null
  configuration: RabitTheme
  changeSummary: string
  source: RevisionSource
  connectionId: string | null
  createdAt: string
}

export interface AppearanceChangedEvent {
  revision: number
  themeId: string | null
  source: "manual" | "mcp" | "restore"
  changedAt: string
}

const blockedInputFragments = [
  "url(",
  "expression(",
  "javascript:",
  "data:text/html",
  "<script",
  "<svg",
  "@import",
  "__proto__",
  "constructor",
  "prototype",
] as const

export class ThemeValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ThemeValidationError"
  }
}

export function assertSafeAppearanceInput(raw: unknown): void {
  const serialized = JSON.stringify(raw) ?? ""
  const lower = serialized.toLowerCase()
  for (const frag of blockedInputFragments) {
    if (lower.includes(frag)) {
      throw new ThemeValidationError(
        `Unsafe or unsupported input fragment rejected: ${frag}`,
      )
    }
  }
}

export const themeTokenPatchSchema = z
  .record(
    z.string().min(1).max(96),
    z.union([z.string().max(120), z.number(), z.boolean(), z.null()]),
  )
  .refine(
    (obj) => Object.keys(obj).length <= 120,
    "Too many token overrides in one patch.",
  )

const scalarSafePaths = new Set([
  "name",
  "appearance",
  "baseTheme",
  "syntaxPreset",
  "surfaces.radius",
  "surfaces.borderWidth",
  "surfaces.bevelIntensity",
  "surfaces.depth",
  "motion.preset",
  "motion.duration",
  "motion.reveal",
  "motion.spring",
  "motion.background",
  "motion.carousel",
  "motion.particles",
  "layout.density",
  "layout.readingWidth",
  "layout.sidebarWidth",
  "layout.tocWidth",
  "layout.paragraphSpacing",
  "layout.codePadding",
  "layout.tablePadding",
  "layout.cardPadding",
  "scrollbar.width",
  "scrollbar.radius",
  "scrollbar.track",
  "scrollbar.thumb",
  "scrollbar.hover",
  "scrollbar.active",
  "scrollbar.border",
  "scrollbar.mascot",
  "scrollbar.showTrack",
  "backgrounds.grid.enabled",
  "backgrounds.grid.size",
  "backgrounds.grid.opacity",
  "backgrounds.grid.color",
  "backgrounds.grid.fade",
  "backgrounds.dots.enabled",
  "backgrounds.dots.spacing",
  "backgrounds.dots.radius",
  "backgrounds.dots.opacity",
  "backgrounds.dots.color",
  "backgrounds.mesh.enabled",
  "backgrounds.mesh.opacity",
  "backgrounds.mesh.color",
  "backgrounds.mesh.animated",
  "backgrounds.glow.enabled",
  "backgrounds.glow.intensity",
  "backgrounds.glow.color",
  "backgrounds.glow.position",
])

export function isAllowedTokenPath(path: string): boolean {
  if (scalarSafePaths.has(path)) return true
  if (path.startsWith("colors.")) {
    const key = path.slice("colors.".length)
    return Object.hasOwn(colorTokens, key)
  }
  if (path.startsWith("syntax.")) {
    const key = path.slice("syntax.".length)
    return Object.hasOwn(syntaxScopes, key)
  }
  if (path.startsWith("diagrams.")) {
    const key = path.slice("diagrams.".length)
    return Object.hasOwn(diagramTokens, key)
  }
  if (path.startsWith("fonts.")) {
    const [, role, prop] = path.split(".")
    return (
      Boolean(role && Object.hasOwn(fontRoles, role)) &&
      Boolean(
        prop &&
        [
          "family",
          "size",
          "weight",
          "lineHeight",
          "letterSpacing",
          "ligatures",
        ].includes(prop),
      )
    )
  }
  return false
}

export function applyThemePatch(
  baseTheme: RabitTheme,
  patch: Record<string, string | number | boolean | null>,
): RabitTheme {
  assertSafeAppearanceInput(patch)
  const clone = structuredClone(
    exportableTheme(baseTheme),
  ) as unknown as Record<string, unknown>

  for (const [path, rawValue] of Object.entries(patch)) {
    if (!isAllowedTokenPath(path)) {
      throw new ThemeValidationError(
        `Unsupported or restricted token path: ${path}`,
      )
    }
    if (
      path.startsWith("fonts.") &&
      path.endsWith(".family") &&
      typeof rawValue === "string"
    ) {
      if (!getFontCatalogEntry(rawValue)) {
        throw new ThemeValidationError(
          `Unsupported or unavailable font family: ${rawValue}`,
        )
      }
    }

    const parts = path.split(".")
    let cursor = clone
    for (let i = 0; i < parts.length - 1; i++) {
      const seg = parts[i]!
      if (seg === "__proto__" || seg === "constructor" || seg === "prototype") {
        throw new ThemeValidationError("Restricted key path.")
      }
      if (!cursor[seg] || typeof cursor[seg] !== "object") {
        if (rawValue === null) {
          cursor = {}
          break
        }
        cursor[seg] = {}
      }
      cursor = cursor[seg] as Record<string, unknown>
    }
    const leaf = parts[parts.length - 1]!
    if (rawValue === null) {
      delete cursor[leaf]
    } else if (
      typeof rawValue === "string" &&
      (path.startsWith("colors.") ||
        path.startsWith("syntax.") ||
        path.startsWith("diagrams.") ||
        path.endsWith(".color") ||
        [
          "scrollbar.track",
          "scrollbar.thumb",
          "scrollbar.hover",
          "scrollbar.active",
          "scrollbar.border",
        ].includes(path))
    ) {
      const normalized = normalizeColor(rawValue)
      if (!normalized) {
        throw new ThemeValidationError(`Invalid color value for ${path}`)
      }
      cursor[leaf] = normalized
    } else {
      cursor[leaf] = rawValue
    }
  }

  const parsed = validateTheme(clone)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    throw new ThemeValidationError(
      first
        ? `${first.path.join(".") || "theme"}: ${first.message}`
        : "Theme validation failed.",
    )
  }
  return parsed.data
}

export function exportThemeFormatted(
  theme: RabitTheme,
  format: "rabit_json" | "vscode_subset" | "css_variables",
): { content: string; format: string; warnings: string[] } {
  const safeTheme = exportableTheme(theme)
  if (format === "rabit_json") {
    return {
      content: themeJson(safeTheme),
      format: "rabit_json",
      warnings: [],
    }
  }
  if (format === "css_variables") {
    const vars = resolveStyles(safeTheme)
    const lines = [
      `:root[data-theme="${safeTheme.appearance}"] {`,
      ...Object.entries(vars)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `  ${k}: ${v};`),
      `}`,
    ]
    return {
      content: lines.join("\n"),
      format: "css_variables",
      warnings: [],
    }
  }

  // VS Code subset mapped strictly through supported keys.
  const warnings: string[] = [
    "Exported only VS Code tokens supported by Rabit; workspace bevel, motion, and layout fields are omitted.",
  ]
  const vsPayload = {
    $schema: "vscode://schemas/color-theme",
    name: safeTheme.name,
    type: safeTheme.appearance,
    colors: {
      "editor.background":
        safeTheme.colors?.codeBackground ?? safeTheme.colors?.background,
      "editor.foreground":
        safeTheme.colors?.codeForeground ?? safeTheme.colors?.foreground,
      "sideBar.background": safeTheme.colors?.sidebarBackground,
      "sideBar.foreground": safeTheme.colors?.sidebarForeground,
      "titleBar.activeBackground": safeTheme.colors?.headerBackground,
      "titleBar.activeForeground": safeTheme.colors?.headerForeground,
      focusBorder: safeTheme.colors?.focusRing,
      "button.background": safeTheme.colors?.primary,
      "button.foreground": safeTheme.colors?.primaryForeground,
      "input.background": safeTheme.colors?.inputBackground,
      "input.border": safeTheme.colors?.inputBorder,
    },
    semanticTokenColors: safeTheme.syntax ?? {},
  }
  return {
    content: JSON.stringify(vsPayload, null, 2),
    format: "vscode_subset",
    warnings,
  }
}

export async function computeProposalDigest(payload: {
  targetThemeId: string | null
  operation: string
  baseRevision: number
  changes: ThemeChange[]
  candidateConfiguration: RabitTheme
}): Promise<string> {
  const canonical = JSON.stringify({
    targetThemeId: payload.targetThemeId,
    operation: payload.operation,
    baseRevision: payload.baseRevision,
    changes: payload.changes.map((c) => ({
      path: c.path,
      op: c.operation,
      next: c.proposedValue,
    })),
    cfgId: payload.candidateConfiguration.id,
    cfgApp: payload.candidateConfiguration.appearance,
    cfgBase: payload.candidateConfiguration.baseTheme,
    cfgJson: themeJson(payload.candidateConfiguration),
  })
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonical),
  )
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

export function buildProposalAnalysis(
  beforeTheme: RabitTheme,
  afterTheme: RabitTheme,
) {
  const changes = computeThemeDiff(beforeTheme, afterTheme)
  const validation = evaluateThemeAccessibility(afterTheme)
  return { changes, validation }
}

export function validateThemeStrict(candidate: unknown): RabitTheme {
  assertSafeAppearanceInput(candidate)
  const parsed = themeSchema.safeParse(candidate)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new ThemeValidationError(
      issue
        ? `${issue.path.join(".")}: ${issue.message}`
        : "Invalid theme configuration.",
    )
  }
  for (const key of keys(parsed.data.fonts ?? {})) {
    const fam = parsed.data.fonts?.[key]?.family
    if (fam && !getFontCatalogEntry(fam)) {
      throw new ThemeValidationError(`Unsupported font family: ${fam}`)
    }
  }
  return parsed.data
}
