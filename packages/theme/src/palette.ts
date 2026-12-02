import Color from "colorjs.io"
import {
  normalizeColor,
  type RabitTheme,
  type ThemeColor,
  type Tone,
} from "./schema"
import { defaultThemeId } from "./presets"

export const paletteIntentions = [
  "monochrome",
  "graphite",
  "oled",
  "paper",
  "high_contrast",
  "low_glare",
  "custom_accent",
] as const

export type PaletteIntention = (typeof paletteIntentions)[number]

export const colorFormats = ["hex", "rgb", "hsl", "oklch"] as const
export type ColorFormat = (typeof colorFormats)[number]

export function formatColorValue(hex: string, format: ColorFormat): string {
  const normalized = normalizeColor(hex) ?? hex
  if (format === "hex") return normalized
  const parsed = new Color(normalized).to("srgb").toGamut()
  if (format === "rgb") {
    const r = Math.round((parsed.coords[0] ?? 0) * 255)
    const g = Math.round((parsed.coords[1] ?? 0) * 255)
    const b = Math.round((parsed.coords[2] ?? 0) * 255)
    return `rgb(${r} ${g} ${b})`
  }
  if (format === "hsl") {
    const hsl = parsed.to("hsl")
    const h = Math.round(Number.isFinite(hsl.coords[0]) ? hsl.coords[0]! : 0)
    const s = Math.round(hsl.coords[1] ?? 0)
    const l = Math.round(hsl.coords[2] ?? 0)
    return `hsl(${h} ${s}% ${l}%)`
  }
  const oklch = parsed.to("oklch")
  const l = +(oklch.coords[0] ?? 0).toFixed(3)
  const c = +(oklch.coords[1] ?? 0).toFixed(3)
  const h = Math.round(Number.isFinite(oklch.coords[2]) ? oklch.coords[2]! : 0)
  return `oklch(${l} ${c} ${h})`
}

function oklchToHex(l: number, c: number, h: number): string {
  return new Color("oklch", [l, c, ((h % 360) + 360) % 360])
    .to("srgb")
    .toGamut()
    .toString({ format: "hex", collapse: false })
}

export interface GeneratedPaletteResult {
  intention: PaletteIntention
  appearance: Tone
  baseTheme: string
  format: ColorFormat
  tokens: Partial<Record<ThemeColor, string>>
  formattedTokens: Partial<Record<ThemeColor, string>>
  surfaces: NonNullable<RabitTheme["surfaces"]>
  summary: string
}

export function generateThemePaletteByIntention(input: {
  intention: PaletteIntention
  seedColor?: string
  appearance?: Tone
  format?: ColorFormat
}): GeneratedPaletteResult {
  const format = input.format ?? "hex"
  const appearance: Tone =
    input.appearance ?? (input.intention === "paper" ? "light" : "dark")
  const dark = appearance === "dark"

  const seedHex = input.seedColor ? normalizeColor(input.seedColor) : undefined
  const [, rawChroma, rawHue] = seedHex
    ? new Color(seedHex).to("oklch").coords
    : [0.6, 0, 240]
  const hue = Number.isFinite(rawHue) ? rawHue! : 240
  const seedChroma = Number.isFinite(rawChroma) ? rawChroma! : 0.08

  let tokens: Partial<Record<ThemeColor, string>>
  let surfaces: NonNullable<RabitTheme["surfaces"]> = {
    radius: 10,
    borderWidth: 1,
    bevelIntensity: 0.72,
    depth: 0.55,
  }
  let baseTheme = defaultThemeId(appearance)
  let summary = ""

  switch (input.intention) {
    case "oled": {
      baseTheme = "rabit-black"
      tokens = {
        background: "#000000",
        backgroundSecondary: "#070709",
        surface: "#0d0d10",
        surfaceRaised: "#151519",
        surfaceRecessed: "#050507",
        border: "#222228",
        borderStrong: "#3a3a44",
        foreground: "#fafafa",
        textSecondary: "#b0b0ba",
        textMuted: "#7c7c88",
        primary: "#fafafa",
        primaryForeground: "#050507",
        focusRing: "#d4d4d8",
        inputBackground: "#0b0b0e",
        sidebarBackground: "#070709",
        sidebarForeground: "#e4e4e7",
        codeBackground: "#050507",
        codeForeground: "#f4f4f5",
      }
      surfaces = {
        radius: 10,
        borderWidth: 1,
        bevelIntensity: 0.52,
        depth: 0.4,
      }
      summary = "True OLED black canvas with crisp zinc elevation steps."
      break
    }
    case "graphite": {
      baseTheme = dark ? "rabit-graphite" : "rabit-silver"
      tokens = dark
        ? {
            background: "#131417",
            backgroundSecondary: "#17181c",
            surface: "#1c1e23",
            surfaceRaised: "#24272d",
            surfaceRecessed: "#101114",
            border: "#2c3038",
            borderStrong: "#434854",
            foreground: "#f4f5f7",
            textSecondary: "#b2b6c0",
            textMuted: "#868b98",
            primary: "#ededf0",
            primaryForeground: "#121316",
            focusRing: "#c4c8d1",
            inputBackground: "#16171b",
            sidebarBackground: "#17181c",
            sidebarForeground: "#dfe2e8",
            codeBackground: "#101114",
            codeForeground: "#f2f3f5",
          }
        : {
            background: "#f3f4f6",
            backgroundSecondary: "#eaecf0",
            surface: "#fafafa",
            surfaceRaised: "#ffffff",
            surfaceRecessed: "#e4e6eb",
            border: "#cfd3dc",
            borderStrong: "#9097a6",
            foreground: "#17191d",
            textSecondary: "#4b515e",
            textMuted: "#686f7d",
            primary: "#1c1e24",
            primaryForeground: "#ffffff",
            focusRing: "#4b515e",
            inputBackground: "#eef0f3",
            sidebarBackground: "#eaecf0",
            sidebarForeground: "#272a33",
            codeBackground: "#e6e8ee",
            codeForeground: "#17191d",
          }
      surfaces = {
        radius: 10,
        borderWidth: 1,
        bevelIntensity: 0.8,
        depth: 0.62,
      }
      summary = "Neutral Linear/IDE-inspired graphite slate palette."
      break
    }
    case "paper": {
      baseTheme = "rabit-white"
      tokens = {
        background: "#fbfaf7",
        backgroundSecondary: "#f3f1eb",
        surface: "#ffffff",
        surfaceRaised: "#ffffff",
        surfaceRecessed: "#ebe8e0",
        border: "#d8d3c8",
        borderStrong: "#9e9789",
        foreground: "#1c1a17",
        textSecondary: "#544f47",
        textMuted: "#6e685e",
        primary: "#1c1a17",
        primaryForeground: "#fbfaf7",
        focusRing: "#544f47",
        inputBackground: "#f5f3ed",
        sidebarBackground: "#f3f1eb",
        sidebarForeground: "#2b2823",
        codeBackground: "#efede6",
        codeForeground: "#1c1a17",
      }
      surfaces = {
        radius: 8,
        borderWidth: 1,
        bevelIntensity: 0.55,
        depth: 0.35,
      }
      summary =
        "Warm editorial paper theme optimized for long reading sessions."
      break
    }
    case "high_contrast": {
      baseTheme = dark ? "rabit-black" : "rabit-white"
      tokens = dark
        ? {
            background: "#000000",
            backgroundSecondary: "#09090b",
            surface: "#121215",
            surfaceRaised: "#1a1a1f",
            surfaceRecessed: "#000000",
            border: "#52525b",
            borderStrong: "#a1a1aa",
            foreground: "#ffffff",
            textSecondary: "#e4e4e7",
            textMuted: "#c4c4cc",
            primary: "#ffffff",
            primaryForeground: "#000000",
            focusRing: "#ffffff",
            inputBackground: "#09090b",
            sidebarBackground: "#09090b",
            sidebarForeground: "#ffffff",
            codeBackground: "#050507",
            codeForeground: "#ffffff",
          }
        : {
            background: "#ffffff",
            backgroundSecondary: "#f4f4f5",
            surface: "#ffffff",
            surfaceRaised: "#ffffff",
            surfaceRecessed: "#e4e4e7",
            border: "#52525b",
            borderStrong: "#18181b",
            foreground: "#000000",
            textSecondary: "#27272a",
            textMuted: "#3f3f46",
            primary: "#000000",
            primaryForeground: "#ffffff",
            focusRing: "#000000",
            inputBackground: "#ffffff",
            sidebarBackground: "#f4f4f5",
            sidebarForeground: "#000000",
            codeBackground: "#f4f4f5",
            codeForeground: "#000000",
          }
      surfaces = {
        radius: 6,
        borderWidth: 1.5,
        bevelIntensity: 0.85,
        depth: 0.45,
      }
      summary = "Maximum legibility palette exceeding AAA contrast targets."
      break
    }
    case "low_glare": {
      baseTheme = dark ? "rabit-graphite" : "rabit-silver"
      tokens = dark
        ? {
            background: "#161719",
            backgroundSecondary: "#1c1d20",
            surface: "#202226",
            surfaceRaised: "#272a2f",
            surfaceRecessed: "#131416",
            border: "#32353c",
            borderStrong: "#484d57",
            foreground: "#e4e5e8",
            textSecondary: "#afb3bc",
            textMuted: "#8b909a",
            primary: "#dcdde2",
            primaryForeground: "#161719",
            focusRing: "#aeb3bd",
            inputBackground: "#1b1c20",
            sidebarBackground: "#1c1d20",
            sidebarForeground: "#d7d9df",
            codeBackground: "#141518",
            codeForeground: "#e4e5e8",
          }
        : {
            background: "#ecedef",
            backgroundSecondary: "#e3e5e9",
            surface: "#f5f6f8",
            surfaceRaised: "#fafafa",
            surfaceRecessed: "#dcdfe4",
            border: "#c4c8d0",
            borderStrong: "#8e94a0",
            foreground: "#1e2024",
            textSecondary: "#4e535d",
            textMuted: "#676d78",
            primary: "#23262c",
            primaryForeground: "#f5f6f8",
            focusRing: "#525761",
            inputBackground: "#e8eaee",
            sidebarBackground: "#e3e5e9",
            sidebarForeground: "#2a2d34",
            codeBackground: "#dfe2e7",
            codeForeground: "#1e2024",
          }
      surfaces = {
        radius: 10,
        borderWidth: 1,
        bevelIntensity: 0.48,
        depth: 0.35,
      }
      summary = "Softened contrast-safe luminance to reduce eye strain."
      break
    }
    case "custom_accent": {
      const chroma = Math.max(0.06, Math.min(0.18, seedChroma))
      const bg = oklchToHex(dark ? 0.145 : 0.985, 0.008, hue)
      const surface = oklchToHex(dark ? 0.21 : 0.96, 0.01, hue)
      const raised = oklchToHex(dark ? 0.25 : 0.995, 0.01, hue)
      const fg = oklchToHex(dark ? 0.965 : 0.19, 0.008, hue)
      const sec = oklchToHex(dark ? 0.78 : 0.44, 0.012, hue)
      const muted = oklchToHex(dark ? 0.65 : 0.56, 0.01, hue)
      const primary = oklchToHex(dark ? 0.78 : 0.46, chroma, hue)
      tokens = {
        background: bg,
        backgroundSecondary: oklchToHex(dark ? 0.165 : 0.955, 0.009, hue),
        surface,
        surfaceRaised: raised,
        surfaceRecessed: oklchToHex(dark ? 0.12 : 0.91, 0.008, hue),
        border: oklchToHex(dark ? 0.31 : 0.85, 0.012, hue),
        borderStrong: oklchToHex(dark ? 0.44 : 0.65, 0.018, hue),
        foreground: fg,
        textSecondary: sec,
        textMuted: muted,
        primary,
        primaryForeground: dark ? "#09090b" : "#ffffff",
        focusRing: primary,
        accent: oklchToHex(
          dark ? 0.32 : 0.9,
          Math.min(0.05, chroma * 0.4),
          hue,
        ),
        accentForeground: fg,
        inputBackground: oklchToHex(dark ? 0.18 : 0.94, 0.01, hue),
        sidebarBackground: oklchToHex(dark ? 0.165 : 0.955, 0.009, hue),
        sidebarForeground: sec,
        codeBackground: oklchToHex(dark ? 0.12 : 0.92, 0.008, hue),
        codeForeground: fg,
      }
      summary =
        "Bounded OKLCH accent palette anchored on a readable neutral frame."
      break
    }
    case "monochrome":
    default: {
      baseTheme = dark ? "rabit-black" : "rabit-white"
      tokens = dark
        ? {
            background: "#09090b",
            backgroundSecondary: "#121214",
            surface: "#18181b",
            surfaceRaised: "#202024",
            surfaceRecessed: "#0e0e10",
            border: "#27272a",
            borderStrong: "#3f3f46",
            foreground: "#fafafa",
            textSecondary: "#a1a1aa",
            textMuted: "#7a7a85",
            primary: "#fafafa",
            primaryForeground: "#09090b",
            focusRing: "#a1a1aa",
            inputBackground: "#141416",
            sidebarBackground: "#121214",
            sidebarForeground: "#d4d4d8",
            codeBackground: "#0e0e10",
            codeForeground: "#e4e4e7",
          }
        : {
            background: "#ffffff",
            backgroundSecondary: "#f4f4f5",
            surface: "#fafafa",
            surfaceRaised: "#ffffff",
            surfaceRecessed: "#e9e9ec",
            border: "#d4d4d8",
            borderStrong: "#a1a1aa",
            foreground: "#09090b",
            textSecondary: "#52525b",
            textMuted: "#6c6c75",
            primary: "#09090b",
            primaryForeground: "#ffffff",
            focusRing: "#52525b",
            inputBackground: "#f4f4f5",
            sidebarBackground: "#f4f4f5",
            sidebarForeground: "#3f3f46",
            codeBackground: "#e9e9ec",
            codeForeground: "#18181b",
          }
      surfaces = {
        radius: 10,
        borderWidth: 1,
        bevelIntensity: 0.76,
        depth: 0.55,
      }
      summary = "Rabit precision monochrome zinc palette."
      break
    }
  }

  const formattedTokens: Partial<Record<ThemeColor, string>> = {}
  for (const [k, v] of Object.entries(tokens) as [ThemeColor, string][]) {
    formattedTokens[k] = formatColorValue(v, format)
  }

  return {
    intention: input.intention,
    appearance,
    baseTheme,
    format,
    tokens,
    formattedTokens,
    surfaces,
    summary,
  }
}
