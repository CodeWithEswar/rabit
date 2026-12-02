import type { Database, Json } from "@rabit/database"
import {
  editable,
  preset,
  validateTheme,
  type CloudAppearanceSnapshot,
  type ProposalStatus,
  type RabitTheme,
  type RevisionSource,
  type ThemeAccessibilityReport,
  type ThemeChange,
  type ThemeChangeProposal,
  type ThemeRevisionRecord,
} from "@rabit/theme"
import type { UserThemeRecord } from "./adapter"

export type ThemeRow = Database["public"]["Tables"]["user_themes"]["Row"]
export type PreferenceRow =
  Database["public"]["Tables"]["user_appearance_preferences"]["Row"]
export type ProposalRow =
  Database["public"]["Tables"]["theme_change_proposals"]["Row"]
export type RevisionRow = Database["public"]["Tables"]["theme_revisions"]["Row"]
export type PolicyRow =
  Database["public"]["Tables"]["mcp_appearance_policies"]["Row"]

export function coerceThemeConfiguration(
  raw: Json,
  fallbackName: string,
  baseTheme: string,
): RabitTheme {
  const checked = validateTheme(raw)
  if (checked.success) return checked.data
  const base = preset(baseTheme) ?? preset("rabit-black")!
  return editable(base, fallbackName)
}

export function mapThemeRow(row: ThemeRow): UserThemeRecord {
  return {
    id: row.id,
    name: row.name,
    baseTheme: row.base_theme,
    schemaVersion: row.schema_version,
    configuration: coerceThemeConfiguration(
      row.configuration,
      row.name,
      row.base_theme,
    ),
    revision: row.revision,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapPreferenceRow(
  row: PreferenceRow | null,
): CloudAppearanceSnapshot | null {
  if (!row) return null
  return {
    appearanceMode:
      row.appearance_mode === "light" || row.appearance_mode === "system"
        ? row.appearance_mode
        : "dark",
    activeCustomThemeId: row.active_custom_theme_id,
    builtinThemeKey: row.builtin_theme_key,
    systemLightThemeKey: row.system_light_theme_key,
    systemDarkThemeKey: row.system_dark_theme_key,
    interfaceFontKey: row.interface_font_key,
    readingFontKey: row.reading_font_key,
    codeFontKey: row.code_font_key,
    density:
      row.density === "compact" || row.density === "spacious"
        ? row.density
        : "comfortable",
    revision: row.revision,
  }
}

export function mapProposalRow(row: ProposalRow): ThemeChangeProposal {
  const isExpiredPending =
    row.status === "pending" && Date.parse(row.expires_at) <= Date.now()
  return {
    id: row.id,
    userId: row.user_id,
    grantId: row.grant_id,
    clientId: row.client_id,
    clientName: row.client_name,
    targetThemeId: row.target_theme_id,
    operation: row.operation,
    baseRevision: row.base_revision,
    changes: (Array.isArray(row.changes)
      ? row.changes
      : []) as unknown as ThemeChange[],
    candidateConfiguration: coerceThemeConfiguration(
      row.candidate_configuration,
      "Proposed theme",
      "rabit-black",
    ),
    candidatePreferences:
      row.candidate_preferences &&
      typeof row.candidate_preferences === "object" &&
      !Array.isArray(row.candidate_preferences)
        ? (row.candidate_preferences as unknown as CloudAppearanceSnapshot)
        : null,
    changeDigest: row.change_digest,
    validation: row.validation_result as unknown as ThemeAccessibilityReport,
    status: (isExpiredPending ? "expired" : row.status) as ProposalStatus,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    approvedAt: row.approved_at,
    appliedAt: row.applied_at,
    rejectedAt: row.rejected_at,
  }
}

export function mapRevisionRow(row: RevisionRow): ThemeRevisionRecord {
  return {
    id: row.id,
    userId: row.user_id,
    themeId: row.theme_id,
    targetKey: row.target_key,
    revision: row.revision,
    parentRevision: row.parent_revision,
    configuration: coerceThemeConfiguration(
      row.configuration,
      "Saved revision",
      "rabit-black",
    ),
    changeSummary: row.change_summary,
    source: row.source as RevisionSource,
    connectionId: row.connection_id,
    createdAt: row.created_at,
  }
}
