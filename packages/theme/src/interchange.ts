import { colorTokens, syntaxScopes } from "./contract"
import { defaultThemeId, preset } from "./presets"
import {
  normalizeColor,
  readThemeJson,
  validateTheme,
  type RabitTheme,
  type ThemeColor,
} from "./schema"

export const vsColorMap = {
  "editor.background": "codeBackground",
  "editor.foreground": "codeForeground",
  "editor.lineHighlightBackground": "codeLineHighlight",
  "editor.selectionBackground": "codeSelection",
  "editorLineNumber.foreground": "codeLineNumber",
  "editorGutter.background": "codeGutter",
  "editorWidget.background": "surfaceOverlay",
  "sideBar.background": "sidebarBackground",
  "sideBar.foreground": "sidebarForeground",
  "sideBar.border": "sidebarBorder",
  "sideBarSectionHeader.foreground": "sidebarGroup",
  "titleBar.activeBackground": "headerBackground",
  "titleBar.activeForeground": "headerForeground",
  "list.activeSelectionBackground": "sidebarActive",
  "list.hoverBackground": "sidebarHover",
  focusBorder: "focusRing",
  "button.background": "primary",
  "button.foreground": "primaryForeground",
  "button.hoverBackground": "primaryHover",
  "input.background": "inputBackground",
  "input.border": "inputBorder",
  "textLink.foreground": "textLink",
  "textLink.activeForeground": "textLinkHover",
  "diffEditor.insertedLineBackground": "diffAdded",
  "diffEditor.removedLineBackground": "diffRemoved",
  "scrollbarSlider.background": null,
} as const satisfies Record<string, ThemeColor | null>

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
const semantic: Record<string, keyof typeof syntaxScopes> = {
  comment: "comment",
  keyword: "keyword",
  string: "string",
  number: "number",
  regexp: "regexp",
  operator: "operator",
  function: "function",
  method: "function",
  type: "type",
  class: "class",
  interface: "interface",
  parameter: "parameter",
  property: "property",
  variable: "variable",
  enumMember: "constant",
}
const byScope = Object.entries(syntaxScopes)
  .flatMap(([key, scopes]) =>
    scopes.map((scope) => ({ scope, key: key as keyof typeof syntaxScopes })),
  )
  .sort((a, b) => b.scope.length - a.scope.length)

export type ImportResult = {
  theme: RabitTheme
  format: "Rabit" | "VS Code"
  accepted: number
  unsupported: string[]
  invalid: string[]
}

export function importTheme(source: string): ImportResult {
  const value = readThemeJson(source)
  const raw = record(value)
  if (
    "version" in raw ||
    ("$schema" in raw && String(raw.$schema).startsWith("rabit-"))
  ) {
    const parsed = validateTheme(value)
    if (!parsed.success)
      throw new Error(
        parsed.error.issues
          .map((issue) => issue.path.join(".") + ": " + issue.message)
          .slice(0, 8)
          .join("\n"),
      )
    const theme = parsed.data
    return {
      theme,
      format: "Rabit",
      accepted:
        Object.keys(theme.colors ?? {}).length +
        Object.keys(theme.syntax ?? {}).length,
      unsupported: !preset(theme.baseTheme)
        ? ["Missing base preset: " + theme.baseTheme]
        : [],
      invalid: [],
    }
  }
  if (
    typeof raw.name !== "string" ||
    (!("colors" in raw) &&
      !("tokenColors" in raw) &&
      !("semanticTokenColors" in raw))
  )
    throw new Error("Choose a Rabit or compatible VS Code theme JSON file.")
  const appearance =
    raw.type === "light" || raw.type === "hcLight" ? "light" : "dark"
  const colors: NonNullable<RabitTheme["colors"]> = {}
  const syntax: NonNullable<RabitTheme["syntax"]> = {}
  const invalid: string[] = [],
    unsupported: string[] = []
  for (const [key, entry] of Object.entries(record(raw.colors))) {
    const mapped = Object.hasOwn(vsColorMap, key)
      ? vsColorMap[key as keyof typeof vsColorMap]
      : null
    const hex = typeof entry === "string" ? normalizeColor(entry) : undefined
    if (mapped && hex) colors[mapped] = hex
    else if (mapped) invalid.push(key)
    else unsupported.push(key)
  }
  for (const rule of Array.isArray(raw.tokenColors) ? raw.tokenColors : []) {
    const { scope, settings } = record(rule)
    const selections = Array.isArray(scope)
      ? scope
      : typeof scope === "string"
        ? scope.split(",")
        : []
    const tint = record(settings).foreground
    for (const value of selections) {
      if (typeof value !== "string") continue
      const selector = value.trim()
      const mapped = byScope.find(
        ({ scope }) => selector === scope || selector.startsWith(scope + "."),
      )
      const hex = typeof tint === "string" ? normalizeColor(tint) : undefined
      if (mapped && hex) syntax[mapped.key] = hex
      else if (mapped) invalid.push(selector)
      else unsupported.push(selector)
    }
  }
  for (const [selector, style] of Object.entries(
    record(raw.semanticTokenColors),
  )) {
    const key = Object.hasOwn(semantic, selector)
      ? semantic[selector]
      : undefined
    const tint = typeof style === "string" ? style : record(style).foreground
    const hex = typeof tint === "string" ? normalizeColor(tint) : undefined
    if (key && hex) syntax[key] = hex
    else if (key) invalid.push(selector)
    else unsupported.push(selector)
  }
  for (const key of Object.keys(raw))
    if (
      ![
        "$schema",
        "name",
        "type",
        "colors",
        "tokenColors",
        "semanticTokenColors",
        "semanticHighlighting",
      ].includes(key)
    )
      unsupported.push(key)
  const mappedScrollbar = record(raw.colors)["scrollbarSlider.background"]
  const scrollbar =
    typeof mappedScrollbar === "string"
      ? normalizeColor(mappedScrollbar)
      : undefined
  if (scrollbar)
    unsupported.splice(unsupported.indexOf("scrollbarSlider.background"), 1)
  const theme = validateTheme({
    $schema: "rabit-theme-v1",
    version: 1,
    id: "vscode-import",
    name: raw.name,
    appearance,
    baseTheme: defaultThemeId(appearance),
    colors,
    syntax,
    ...(scrollbar ? { scrollbar: { thumb: scrollbar } } : {}),
  })
  if (!theme.success)
    throw new Error("Enter a valid theme name before importing.")
  return {
    theme: theme.data,
    format: "VS Code",
    accepted:
      Object.keys(colors).length +
      Object.keys(syntax).length +
      Number(!!scrollbar),
    unsupported: [...new Set(unsupported)],
    invalid: [...new Set(invalid)],
  }
}

export const mappedColors = Object.entries(vsColorMap).flatMap(
  ([origin, key]) => (key ? [[origin, colorTokens[key][0]]] : []),
)
