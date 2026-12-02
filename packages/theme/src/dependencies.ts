import { colorTokens, diagramTokens, syntaxScopes } from "./contract"
import { keys, type ThemeColor } from "./schema"

export const tokenGroups = {
  canvas: {
    description: "Primary reading and application canvas colors.",
    valueType: "color",
    tokens: ["colors.background", "colors.backgroundMuted"],
  },
  layout: {
    description: "Shell framing and layout backdrop colors.",
    valueType: "color",
    tokens: ["colors.backgroundSecondary"],
  },
  surface: {
    description: "Card and panel base surface and text.",
    valueType: "color",
    tokens: ["colors.surface", "colors.surfaceForeground"],
  },
  surfaceRaised: {
    description: "Elevated Solid Bevel cards and raised controls.",
    valueType: "color",
    tokens: ["colors.surfaceRaised"],
  },
  surfaceInset: {
    description: "Recessed Solid Bevel wells and code/preview containers.",
    valueType: "color",
    tokens: ["colors.surfaceRecessed"],
  },
  surfaceFrame: {
    description: "Outer workspace framing borders and bevel surfaces.",
    valueType: "color",
    tokens: [
      "colors.borderSubtle",
      "colors.borderInner",
      "colors.edgeHighlight",
    ],
  },
  surfaceHover: {
    description: "Interactive row and item hover surface fill.",
    valueType: "color",
    tokens: ["colors.surfaceHover"],
  },
  surfaceActive: {
    description: "Pressed or active surface selection state.",
    valueType: "color",
    tokens: ["colors.surfaceActive"],
  },
  border: {
    description: "Standard semantic separators and outlines.",
    valueType: "color",
    tokens: ["colors.border", "colors.borderInner"],
  },
  borderStrong: {
    description:
      "Emphasized selection, active card, and focus divider borders.",
    valueType: "color",
    tokens: ["colors.borderStrong"],
  },
  edgeHighlight: {
    description: "Top inner Solid Bevel edge highlight.",
    valueType: "color",
    tokens: ["colors.edgeHighlight"],
  },
  textPrimary: {
    description: "Primary foreground and article body text colors.",
    valueType: "color",
    tokens: [
      "colors.foreground",
      "colors.articleForeground",
      "colors.articleHeading",
    ],
  },
  textSecondary: {
    description: "Secondary metadata and description text.",
    valueType: "color",
    tokens: ["colors.textSecondary", "colors.footnote"],
  },
  textMuted: {
    description: "Muted captions and disabled text.",
    valueType: "color",
    tokens: ["colors.textMuted", "colors.textDisabled"],
  },
  input: {
    description: "Form input surfaces and borders.",
    valueType: "color",
    tokens: ["colors.inputBackground", "colors.inputBorder"],
  },
  focus: {
    description: "Keyboard focus ring and primary interaction colors.",
    valueType: "color",
    tokens: ["colors.focusRing", "colors.primary", "colors.primaryForeground"],
  },
  selection: {
    description: "Text and active selection highlights.",
    valueType: "color",
    tokens: [
      "colors.selectionBackground",
      "colors.selectionForeground",
      "colors.accent",
      "colors.accentForeground",
    ],
  },
  tooltip: {
    description: "Popover, tooltip, and floating overlay backgrounds.",
    valueType: "color",
    tokens: ["colors.surfaceOverlay"],
  },
  sidebar: {
    description: "Sidebar panel surfaces, navigation items, and borders.",
    valueType: "color",
    tokens: [
      "colors.sidebarBackground",
      "colors.sidebarForeground",
      "colors.sidebarBorder",
      "colors.sidebarHover",
      "colors.sidebarActive",
      "colors.sidebarGroup",
    ],
  },
  header: {
    description: "Top toolbar and breadcrumb bar colors.",
    valueType: "color",
    tokens: [
      "colors.headerBackground",
      "colors.headerForeground",
      "colors.headerBorder",
      "colors.navigationHover",
      "colors.navigationIndicator",
      "colors.breadcrumbForeground",
    ],
  },
  dialog: {
    description: "Dialog backdrop overlay surface.",
    valueType: "color",
    tokens: ["colors.surfaceOverlay", "colors.borderStrong"],
  },
  scrollbar: {
    description: "Custom scrollbar track, thumb, and dimension tokens.",
    valueType: "mixed",
    tokens: [
      "scrollbar.track",
      "scrollbar.thumb",
      "scrollbar.hover",
      "scrollbar.active",
      "scrollbar.border",
      "scrollbar.width",
      "scrollbar.radius",
    ],
  },
  syntax: {
    description:
      "Code block surface, line numbers, diffs, and Shiki token scopes.",
    valueType: "color",
    tokens: [
      "colors.codeBackground",
      "colors.codeForeground",
      "colors.codeHeader",
      "colors.codeBorder",
      "colors.codeGutter",
      "colors.codeLineNumber",
      "colors.codeLineHighlight",
      "colors.codeSelection",
      "colors.diffAdded",
      "colors.diffRemoved",
      ...keys(syntaxScopes).map((scope) => `syntax.${scope}`),
    ],
  },
  semantic: {
    description:
      "Semantic feedback statuses (success, warning, danger, info) and diagrams.",
    valueType: "color",
    tokens: [
      "colors.success",
      "colors.successForeground",
      "colors.warning",
      "colors.warningForeground",
      "colors.danger",
      "colors.dangerForeground",
      "colors.information",
      "colors.informationForeground",
      ...keys(diagramTokens).map((key) => `diagrams.${key}`),
    ],
  },
} as const

export type TokenGroupId = keyof typeof tokenGroups

export interface TokenDependency {
  id: string
  label: string
  foregroundToken: string
  backgroundToken: string
  minRatio: number
  kind: "text" | "non_text"
  affectedComponents: readonly string[]
}

export const semanticDependencies: readonly TokenDependency[] = [
  {
    id: "canvas-primary-text",
    label: "Primary text on canvas",
    foregroundToken: "colors.foreground",
    backgroundToken: "colors.background",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Article body", "Page headings", "Shell labels"],
  },
  {
    id: "canvas-secondary-text",
    label: "Secondary text on canvas",
    foregroundToken: "colors.textSecondary",
    backgroundToken: "colors.background",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Descriptions", "Breadcrumbs", "Metadata"],
  },
  {
    id: "surface-primary-text",
    label: "Card text on main surface",
    foregroundToken: "colors.surfaceForeground",
    backgroundToken: "colors.surface",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Settings cards", "Dialogs", "Overview tiles"],
  },
  {
    id: "raised-muted-text",
    label: "Secondary text on raised surface",
    foregroundToken: "colors.textSecondary",
    backgroundToken: "colors.surfaceRaised",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Elevated cards", "Row descriptions"],
  },
  {
    id: "tooltip-text",
    label: "Tooltip text on floating surface",
    foregroundToken: "colors.foreground",
    backgroundToken: "colors.surfaceOverlay",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Universal tooltips", "Help popovers", "Menus"],
  },
  {
    id: "primary-button",
    label: "Primary action button text",
    foregroundToken: "colors.primaryForeground",
    backgroundToken: "colors.primary",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Primary CTA buttons", "Dialog confirm actions"],
  },
  {
    id: "input-text",
    label: "Input text on input surface",
    foregroundToken: "colors.foreground",
    backgroundToken: "colors.inputBackground",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Text inputs", "Search", "OTP code slots"],
  },
  {
    id: "sidebar-text",
    label: "Sidebar text on sidebar background",
    foregroundToken: "colors.sidebarForeground",
    backgroundToken: "colors.sidebarBackground",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Navigation sidebar", "Settings sidebar"],
  },
  {
    id: "focus-indicator",
    label: "Keyboard focus ring on canvas",
    foregroundToken: "colors.focusRing",
    backgroundToken: "colors.background",
    minRatio: 3.0,
    kind: "non_text",
    affectedComponents: ["Focus rings", "Interactive controls", "OTP slots"],
  },
  {
    id: "code-text",
    label: "Code text on code block surface",
    foregroundToken: "colors.codeForeground",
    backgroundToken: "colors.codeBackground",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Code blocks", "Inline code", "Token diffs"],
  },
  {
    id: "danger-text",
    label: "Error text on danger badge/button",
    foregroundToken: "colors.dangerForeground",
    backgroundToken: "colors.danger",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Destructive actions", "Validation callouts"],
  },
  {
    id: "warning-text",
    label: "Warning text on warning surface",
    foregroundToken: "colors.warningForeground",
    backgroundToken: "colors.warning",
    minRatio: 4.5,
    kind: "text",
    affectedComponents: ["Warning banners", "Contrast alerts"],
  },
]

export function getTokenDependencies(
  tokenPath?: string,
): readonly TokenDependency[] {
  if (!tokenPath) return semanticDependencies
  const normalized = tokenPath.includes(".")
    ? tokenPath
    : (`colors.${tokenPath}` as string)
  return semanticDependencies.filter(
    (dep) =>
      dep.foregroundToken === normalized || dep.backgroundToken === normalized,
  )
}

export function isApprovedColorToken(key: string): key is ThemeColor {
  return Object.hasOwn(colorTokens, key)
}
