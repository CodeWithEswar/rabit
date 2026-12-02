import Color from "colorjs.io"
import { colorTokens, diagramTokens } from "./contract"
import { defaultThemeId, preset, syntaxPalettes } from "./presets"
import { keys, type RabitTheme, type ThemeColor, type Tone } from "./schema"

export type StyleTokens = Record<string, string>

export function resolveTheme(theme: RabitTheme): RabitTheme {
  const base = preset(theme.baseTheme)
  const compatible = base?.appearance === theme.appearance ? base : undefined
  return {
    ...theme,
    baseTheme: compatible?.id ?? defaultThemeId(theme.appearance),
    colors: { ...compatible?.colors, ...theme.colors },
    syntaxPreset: theme.syntaxPreset ?? compatible?.syntaxPreset,
    syntax: { ...compatible?.syntax, ...theme.syntax },
  }
}

export const syntaxVariable = (key: string) => "--syntax-" + key
const px = (value: number) => value + "px"
const colorMix = (foreground: string, background: string, amount: number) =>
  `color-mix(in srgb, ${foreground} ${Math.round(amount * 100)}%, ${background})`

const baselineBorders = {
  light: {
    border: "#d4d4d8",
    borderSubtle: "#cccdd2",
    borderInner: "#d6d6dc",
    borderStrong: "#a1a1aa",
    edgeHighlight: "#e7e7eb",
    inputBorder: "#c9c9d0",
  },
  dark: {
    border: "#27272a",
    borderSubtle: "#202024",
    borderInner: "#303036",
    borderStrong: "#3f3f46",
    edgeHighlight: "#35353a",
    inputBorder: "#34343b",
  },
}

function borderColors(theme: RabitTheme) {
  const { colors, appearance } = theme
  const defaults = baselineBorders[appearance]
  const [, baseSurface, baseInk] = preset(defaultThemeId(appearance))!.palette
  const surface = colors?.surface ?? colors?.background ?? baseSurface!
  const ink = colors?.foreground ?? baseInk!
  const tinted = colors?.surface && colors?.foreground && colors?.background
  const mix = (color: string, strength: number) =>
    Color.mix(surface, color, strength, {
      space: "srgb",
      premultiplied: true,
    }).toString({ format: "hex", collapse: false })
  const border = colors?.border

  return {
    border: border ?? (tinted ? mix(ink, 0.16) : defaults.border),
    borderSubtle:
      colors?.borderSubtle ??
      (border
        ? mix(border, 0.78)
        : tinted
          ? mix(ink, 0.11)
          : defaults.borderSubtle),
    borderInner:
      colors?.borderInner ??
      (border
        ? mix(border, 0.9)
        : tinted
          ? mix(ink, 0.19)
          : defaults.borderInner),
    borderStrong:
      colors?.borderStrong ??
      border ??
      (tinted ? mix(ink, 0.33) : defaults.borderStrong),
    edgeHighlight:
      colors?.edgeHighlight ??
      (border
        ? mix(border, 0.55)
        : tinted
          ? mix(ink, 0.22)
          : defaults.edgeHighlight),
    inputBorder:
      colors?.inputBorder ??
      colors?.borderStrong ??
      border ??
      (tinted ? mix(ink, 0.22) : defaults.inputBorder),
  }
}

const motionPresets = {
  system: 1,
  reduced: 0.12,
  subtle: 0.72,
  standard: 1,
  expressive: 1.55,
  disabled: 0,
}

export function resolveStyles(theme: RabitTheme): StyleTokens {
  const resolved = resolveTheme(theme)
  const styles: StyleTokens = {}
  function set(name: string, value: string | undefined) {
    if (value !== undefined) styles[name] = value
  }
  function number(
    name: string,
    value: number | undefined,
    format: (number: number) => string = String,
  ) {
    if (value !== undefined) set(name, format(value))
  }
  function toggle(name: string, value: boolean | undefined) {
    if (value !== undefined) set(name, value ? "1" : "0")
  }

  for (const key of keys(resolved.colors ?? {}))
    set(colorTokens[key][1], resolved.colors?.[key])
  const palette = {
    ...syntaxPalettes[resolved.syntaxPreset ?? "rabit"],
    ...resolved.syntax,
  }
  for (const key of keys(palette)) set(syntaxVariable(key), palette[key])
  for (const key of keys(resolved.diagrams ?? {}))
    set(diagramTokens[key][1], resolved.diagrams?.[key])

  const background = resolved.colors?.background
  const surface = resolved.colors?.surface
  const foreground = resolved.colors?.foreground
  if (
    (background && surface && foreground) ||
    resolved.colors?.border ||
    resolved.colors?.borderStrong
  ) {
    const borders = borderColors(resolved)
    for (const key of keys(borders)) set(colorTokens[key][1], borders[key])
  }
  if (background && surface && foreground) {
    set(
      "--surface-secondary",
      styles["--surface-secondary"] ?? colorMix(surface, background, 0.72),
    )
    set(
      "--surface-recessed",
      styles["--surface-recessed"] ?? colorMix(surface, background, 0.32),
    )
    set("--surface-shell", colorMix(surface, background, 0.55))
    set(
      "--surface-elevated",
      styles["--surface-elevated"] ?? colorMix(foreground, surface, 0.055),
    )
    set(
      "--surface-hover",
      styles["--surface-hover"] ?? colorMix(foreground, surface, 0.08),
    )
    set(
      "--surface-active",
      styles["--surface-active"] ?? colorMix(foreground, surface, 0.13),
    )
    set(
      "--popover",
      styles["--popover"] ?? colorMix(foreground, surface, 0.055),
    )
    set(
      "--tooltip-background",
      styles["--surface-elevated"] ??
        styles["--popover"] ??
        colorMix(foreground, surface, 0.08),
    )
    set(
      "--tooltip-border",
      styles["--border-strong"] ??
        styles["--border"] ??
        colorMix(foreground, surface, 0.22),
    )
    set("--tooltip-text", foreground)
    set(
      "--tooltip-description",
      styles["--text-secondary"] ?? colorMix(foreground, background, 0.65),
    )
    set(
      "--tooltip-shortcut-background",
      styles["--surface-secondary"] ?? surface,
    )
    set(
      "--tooltip-shortcut-border",
      styles["--border"] ?? colorMix(foreground, surface, 0.16),
    )
    set("--text-body", styles["--text-body"] ?? foreground)
    set("--brand-ink", foreground)
  }

  for (const [role, settings] of Object.entries(resolved.fonts ?? {})) {
    number("--studio-font-" + role + "-size", settings.size, px)
    number(
      "--studio-font-" + role + "-weight",
      settings.family ? undefined : settings.weight,
    )
    number("--studio-font-" + role + "-leading", settings.lineHeight)
    number("--studio-font-" + role + "-spacing", settings.letterSpacing, px)
    if (settings.ligatures !== undefined)
      set(
        "--studio-font-" + role + "-ligatures",
        settings.ligatures ? "common-ligatures contextual" : "none",
      )
  }

  const bevel = resolved.surfaces
  if (bevel?.radius !== undefined) {
    number("--radius-sm", bevel.radius, (n) => px(n * 0.4))
    number("--radius-md", bevel.radius, (n) => px(n * 0.72))
    number("--radius-lg", bevel.radius, px)
    number("--radius-xl", bevel.radius, (n) => px(n * 1.45))
    number("--radius-card", bevel.radius, (n) => px(n * 1.25))
    number("--radius-panel", bevel.radius, (n) => px(n * 1.8))
  }
  number("--border-width", bevel?.borderWidth, px)
  if (bevel?.bevelIntensity !== undefined)
    set(
      "--shadow-bevel",
      `inset 0 1px 0 ${colorMix("var(--edge-highlight)", "transparent", bevel.bevelIntensity)}`,
    )
  if (bevel?.depth !== undefined) {
    const depth = bevel.depth
    for (const [token, y, blur, opacity] of [
      ["--shadow-raised-sm", 1, 3, 0.32],
      ["--shadow-raised-md", 2, 6, 0.42],
      ["--shadow-elevated", 8, 24, 0.55],
    ] as const)
      set(
        token,
        `var(--shadow-bevel), 0 ${y}px ${blur}px rgb(0 0 0 / ${depth * opacity})`,
      )
    set("--shadow-inset", `inset 0 2px 4px rgb(0 0 0 / ${depth * 0.48})`)
  }

  const bg = resolved.backgrounds
  const pattern = (
    id: string,
    value: { enabled?: boolean; opacity?: number; color?: string } | undefined,
  ) => {
    if (!value) return
    number(
      "--studio-" + id + "-opacity",
      value.enabled === false
        ? 0
        : (value.opacity ?? (value.enabled ? 0.13 : undefined)),
    )
    set("--studio-" + id + "-color", value.color)
  }
  pattern("grid", bg?.grid)
  pattern("dot", bg?.dots)
  pattern("mesh", bg?.mesh)
  number("--studio-grid-size", bg?.grid?.size, px)
  number("--studio-grid-fade", bg?.grid?.fade, (n) => Math.round(n * 100) + "%")
  number("--studio-dot-radius", bg?.dots?.radius, px)
  number("--studio-dot-spacing", bg?.dots?.spacing, px)
  number(
    "--studio-glow-opacity",
    bg?.glow?.enabled === false
      ? 0
      : (bg?.glow?.intensity ?? (bg?.glow?.enabled ? 0.18 : undefined)),
  )
  number("--studio-glow-position", bg?.glow?.position, (n) => n + "%")
  set("--studio-glow-color", bg?.glow?.color)
  if (bg?.mesh?.animated === false || resolved.motion?.background === false)
    set("--studio-background-play", "paused")

  const mascot = resolved.mascot
  for (const id of [
    "fill",
    "outline",
    "ear",
    "accessory",
    "environment",
    "shadow",
  ] as const)
    set("--studio-mascot-" + id, mascot?.[id])
  if (mascot?.idle === false) set("--studio-mascot-play", "paused")

  const particles = resolved.particles
  for (const id of ["primary", "secondary", "highlight", "background"] as const)
    set("--studio-particle-" + id, particles?.[id])
  for (const id of ["brightness", "opacity", "pointer", "glow"] as const)
    number("--studio-particle-" + id, particles?.[id])

  const scrollbar = resolved.scrollbar
  set("--scrollbar-track", scrollbar?.track)
  set("--scrollbar-thumb", scrollbar?.thumb)
  set("--scrollbar-thumb-hover", scrollbar?.hover)
  set("--scrollbar-thumb-active", scrollbar?.active)
  set("--studio-scrollbar-border", scrollbar?.border)
  number("--studio-scrollbar-width", scrollbar?.width, px)
  number("--studio-scrollbar-radius", scrollbar?.radius, px)
  if (scrollbar?.showTrack === false)
    set("--studio-scrollbar-track-display", "none")
  if (scrollbar?.showTrack === true)
    set("--studio-native-track", "var(--scrollbar-track)")
  if (scrollbar?.mascot === false) set("--studio-scrollbar-mascot", "none")
  const cursor = resolved.cursor
  toggle("--studio-cursor-enabled", cursor?.enabled)
  set("--studio-cursor-color", cursor?.color)
  number("--studio-cursor-size", cursor?.size, px)
  number("--studio-cursor-opacity", cursor?.opacity)
  set("--studio-cursor-spotlight", cursor?.spotlight)
  number("--studio-cursor-spotlight-radius", cursor?.spotlightRadius, px)
  number(
    "--studio-cursor-spotlight-intensity",
    cursor?.spotlightIntensity,
    (n) => n * 100 + "%",
  )
  number(
    "--studio-cursor-magnet",
    cursor?.magnet === false ? 0 : cursor?.magnetIntensity,
  )
  const motion = resolved.motion
  const scale = motionPresets[motion?.preset ?? "system"]
  if (motion && (scale !== 1 || motion.duration !== undefined)) {
    const duration = (motion.duration ?? 180) * scale
    for (const [name, multiplier] of [
      ["fast", 0.67],
      ["normal", 1],
      ["slow", 1.33],
      ["spring", 1.78],
      ["exit", 0.81],
    ] as const)
      set("--duration-" + name, Math.round(duration * multiplier) + "ms")
  }
  number("--studio-reveal-duration", motion?.reveal, (n) => n + "ms")
  if (motion?.spring !== undefined) {
    const lift = 1 + 0.08 * motion.spring
    set(
      "--ease-spring",
      `cubic-bezier(0.24, ${0.9 * motion.spring}, 0.32, ${lift})`,
    )
  }
  if (motion?.carousel === false) set("--studio-carousel-play", "paused")
  if (motion?.particles === false) set("--studio-particles-motion", "0")

  const layout = resolved.layout
  if (layout?.density && layout.density !== "comfortable") {
    const compact = layout.density === "compact"
    for (const [size, v] of [
      ["xs", 28],
      ["sm", 32],
      ["md", 36],
      ["lg", 40],
      ["xl", 44],
    ] as const)
      set("--control-" + size, px(v + (compact ? -2 : 4)))
    set("--control-row", compact ? "30px" : "40px")
    set("--studio-density-gap", compact ? "0.5rem" : "1rem")
    set("--studio-card-padding", compact ? "12px" : "20px")
  }
  number("--studio-reading-width", layout?.readingWidth, px)
  number("--studio-sidebar-width", layout?.sidebarWidth, px)
  number("--studio-toc-width", layout?.tocWidth, px)
  number(
    "--studio-paragraph-spacing",
    layout?.paragraphSpacing,
    (n) => n + "rem",
  )
  number("--studio-code-padding", layout?.codePadding, px)
  number("--studio-table-padding", layout?.tablePadding, px)
  number("--studio-card-padding", layout?.cardPadding, px)
  return styles
}

export function themePalette(theme: RabitTheme): readonly string[] {
  const merged = resolveTheme(theme)
  const baseline = preset(defaultThemeId(merged.appearance))!.palette
  return (
    ["background", "surface", "foreground", "textSecondary", "primary"] as const
  ).map((key, index) => merged.colors?.[key] ?? baseline[index]!)
}

export function themeColor(theme: RabitTheme, key: ThemeColor) {
  const tone = theme.appearance
  const dark = tone === "dark"
  const merged = resolveTheme(theme)
  if (Object.hasOwn(baselineBorders[tone], key))
    return borderColors(merged)[key as keyof typeof baselineBorders.light]
  const [background, surface, foreground, textSecondary, primary] =
    themePalette(theme)
  const defaults: Partial<Record<ThemeColor, string | undefined>> = {
    background,
    surface,
    foreground,
    textSecondary,
    primary,
    primaryForeground: dark ? background : "#ffffff",
    inputBackground: dark ? "#141416" : "#f4f4f5",
    sidebarBackground: dark ? "#121214" : "#f4f4f5",
    sidebarForeground: dark ? "#d4d4d8" : "#3f3f46",
    focusRing: dark ? "#a1a1aa" : "#52525b",
    codeForeground: foreground,
    codeBackground: dark ? "#0e0e10" : "#e9e9ec",
    danger: dark ? "#ff8296" : "#dc2626",
    warning: dark ? "#f6cc75" : "#a16207",
    success: dark ? "#65da9a" : "#15803d",
    dangerForeground: dark ? background : "#ffffff",
    warningForeground: dark ? background : "#ffffff",
    successForeground: dark ? background : "#ffffff",
  }
  return (
    merged.colors?.[key] ??
    defaults[key] ??
    (key.toLowerCase().includes("foreground") ? foreground! : surface!)
  )
}

function luminance(coords: number[]) {
  const linear = coords
    .slice(0, 3)
    .map((value) =>
      value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
    )
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!
}

export function rgb(color: string) {
  const parsed = new Color(color).to("srgb")
  return [...parsed.coords, parsed.alpha] as [number, number, number, number]
}

export function contrast(text: string, surface: string, canvas = "#ffffff") {
  const composite = (top: number[], bottom: number[]) =>
    top
      .slice(0, 3)
      .map((component, i) => component * top[3]! + bottom[i]! * (1 - top[3]!))
  const bg = composite(rgb(surface), rgb(canvas))
  const inks = [luminance(bg), luminance(composite(rgb(text), bg))].sort(
    (a, b) => b - a,
  )
  return (inks[0]! + 0.05) / (inks[1]! + 0.05)
}

export const contrastPairs = [
  ["Body text", "foreground", "background", 4.5],
  ["Secondary text", "textSecondary", "background", 4.5],
  ["Primary button", "primaryForeground", "primary", 4.5],
  ["Input text", "foreground", "inputBackground", 4.5],
  ["Sidebar text", "sidebarForeground", "sidebarBackground", 4.5],
  ["Keyboard focus", "focusRing", "background", 3],
  ["Code text", "codeForeground", "codeBackground", 4.5],
  ["Error", "dangerForeground", "danger", 4.5],
  ["Warning", "warningForeground", "warning", 4.5],
] as const satisfies readonly (readonly [
  string,
  ThemeColor,
  ThemeColor,
  number,
])[]

export const paletteStyles = [
  "Monochromatic",
  "Analogous",
  "Complementary",
  "Split complementary",
  "Neutral",
  "Custom accent",
] as const

export function generatePalette(
  color: string,
  style: (typeof paletteStyles)[number],
  tone: Tone,
) {
  const [lightness, chroma, hue] = new Color(color).to("oklch").coords
  const hueAngle = Number.isFinite(hue) ? hue! : 0
  const chromaValue = Number.isFinite(chroma) ? chroma! : 0
  const offset = {
    Monochromatic: 0,
    Analogous: 30,
    Complementary: 180,
    "Split complementary": 155,
    Neutral: 0,
    "Custom accent": 0,
  }[style]
  const dark = tone === "dark"
  const toHex = (l: number, c: number, h = hueAngle) =>
    new Color("oklch", [l, c, ((h % 360) + 360) % 360])
      .to("srgb")
      .toGamut()
      .toString({ format: "hex" })
  const primary = toHex(
    style === "Custom accent"
      ? Math.min(dark ? 0.89 : 0.54, Math.max(dark ? 0.68 : 0.37, lightness!))
      : dark
        ? 0.81
        : 0.46,
    style === "Neutral" ? 0.018 : Math.max(0.07, Math.min(0.18, chromaValue)),
    hueAngle + offset,
  )
  const surfaceTint =
    style === "Neutral" ? 0.008 : Math.min(0.036, chromaValue * 0.36)
  const values = {
    background: toHex(dark ? 0.17 : 0.983, surfaceTint * 0.7),
    foreground: toHex(dark ? 0.96 : 0.21, surfaceTint),
    surface: toHex(dark ? 0.24 : 0.95, surfaceTint),
    border: toHex(dark ? 0.38 : 0.82, surfaceTint),
    textSecondary: toHex(dark ? 0.77 : 0.45, surfaceTint),
    primary,
    primaryForeground: dark ? "#09090b" : "#ffffff",
    focusRing: primary,
    accent: toHex(
      dark ? 0.34 : 0.88,
      surfaceTint * 2,
      hueAngle + offset + (style === "Split complementary" ? 50 : 0),
    ),
  }
  return values satisfies Partial<Record<ThemeColor, string>>
}
