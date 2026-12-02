import { brandPalettes, type BrandPalette } from "./brand-palettes"
import { type RabitTheme, type Tone } from "./schema"

export const brandCollection = "Brand inspired"
export type Collection =
  "Rabit" | "Developer inspired" | "Accessibility" | typeof brandCollection
export type Preset = Readonly<
  RabitTheme & {
    collection: Collection
    palette: readonly string[]
  }
>

type Palette = readonly [
  id: string,
  name: string,
  appearance: Tone,
  collection: Collection,
  background: string,
  surface: string,
  foreground: string,
  textSecondary: string,
  primary: string,
]

const palettes: readonly Palette[] = [
  [
    "rabit-black",
    "Rabit Black",
    "dark",
    "Rabit",
    "#09090b",
    "#18181b",
    "#fafafa",
    "#a1a1aa",
    "#fafafa",
  ],
  [
    "rabit-white",
    "Rabit White",
    "light",
    "Rabit",
    "#ffffff",
    "#fafafa",
    "#09090b",
    "#52525b",
    "#09090b",
  ],
  [
    "rabit-obsidian",
    "Rabit Obsidian",
    "dark",
    "Rabit",
    "#090a0c",
    "#181b20",
    "#f3f5f8",
    "#a5acb6",
    "#bcc9de",
  ],
  [
    "rabit-graphite",
    "Rabit Graphite",
    "dark",
    "Rabit",
    "#17181a",
    "#24262a",
    "#f2f2f3",
    "#b3b5b9",
    "#dedfe3",
  ],
  [
    "rabit-carbon",
    "Rabit Carbon",
    "dark",
    "Rabit",
    "#10151a",
    "#1b2229",
    "#edf4f8",
    "#aebbc6",
    "#8edcda",
  ],
  [
    "rabit-silver",
    "Rabit Silver",
    "light",
    "Rabit",
    "#f4f5f6",
    "#e9ebee",
    "#24272d",
    "#515b6a",
    "#344e73",
  ],
  [
    "rabit-midnight",
    "Rabit Midnight",
    "dark",
    "Rabit",
    "#0d1223",
    "#171e34",
    "#eef3ff",
    "#b0bdd8",
    "#a7c5ff",
  ],
  [
    "rabit-paper",
    "Rabit Paper",
    "light",
    "Rabit",
    "#fbf7ef",
    "#f1e9dc",
    "#332922",
    "#65564a",
    "#774832",
  ],
  [
    "nord",
    "Nord-inspired",
    "dark",
    "Developer inspired",
    "#262c37",
    "#303a49",
    "#eef2f9",
    "#b6c3d4",
    "#8fcbda",
  ],
  [
    "dracula",
    "Dracula-inspired",
    "dark",
    "Developer inspired",
    "#222331",
    "#2e3043",
    "#f8f6f2",
    "#c2bfd5",
    "#d5b2f9",
  ],
  [
    "tokyo-night",
    "Tokyo Night-inspired",
    "dark",
    "Developer inspired",
    "#161824",
    "#222536",
    "#e7edff",
    "#aeb8d7",
    "#8ea9f7",
  ],
  [
    "monokai",
    "Monokai-inspired",
    "dark",
    "Developer inspired",
    "#23251e",
    "#30332a",
    "#faf7ed",
    "#c0c2ae",
    "#c9e491",
  ],
  [
    "one-dark",
    "One Dark-inspired",
    "dark",
    "Developer inspired",
    "#20242c",
    "#2c313c",
    "#eef2f8",
    "#b0b9c9",
    "#8abdf0",
  ],
  [
    "catppuccin",
    "Catppuccin-inspired",
    "dark",
    "Developer inspired",
    "#1c1c2b",
    "#28293c",
    "#eef0ff",
    "#bec2db",
    "#d5b8ef",
  ],
  [
    "gruvbox",
    "Gruvbox-inspired",
    "dark",
    "Developer inspired",
    "#23201d",
    "#302b25",
    "#f9edd5",
    "#cfbda0",
    "#f3b66d",
  ],
  [
    "solarized-dark",
    "Solarized Dark-inspired",
    "dark",
    "Developer inspired",
    "#052b35",
    "#0c3640",
    "#edf5ea",
    "#b1c4bb",
    "#6dd4cd",
  ],
  [
    "solarized-light",
    "Solarized Light-inspired",
    "light",
    "Developer inspired",
    "#f9f3df",
    "#ede5ce",
    "#203e45",
    "#526267",
    "#21677a",
  ],
  [
    "github-dark",
    "GitHub Dark-inspired",
    "dark",
    "Developer inspired",
    "#0d1117",
    "#171e26",
    "#f0f6fc",
    "#adb8c6",
    "#8bc5fb",
  ],
  [
    "github-light",
    "GitHub Light-inspired",
    "light",
    "Developer inspired",
    "#ffffff",
    "#f3f6fa",
    "#1f2328",
    "#4f5d69",
    "#0960ba",
  ],
  [
    "high-contrast-dark",
    "High Contrast Dark",
    "dark",
    "Accessibility",
    "#000000",
    "#111111",
    "#ffffff",
    "#eeeeee",
    "#ffdb58",
  ],
  [
    "high-contrast-light",
    "High Contrast Light",
    "light",
    "Accessibility",
    "#ffffff",
    "#f5f5f5",
    "#000000",
    "#202020",
    "#003e8a",
  ],
  [
    "low-glare",
    "Low Glare",
    "dark",
    "Accessibility",
    "#20211f",
    "#2b2d28",
    "#e8e9df",
    "#bdc1b5",
    "#ccdab2",
  ],
  [
    "reading-comfort",
    "Reading Comfort",
    "light",
    "Accessibility",
    "#faf4e8",
    "#f1e8d8",
    "#302b24",
    "#635b4d",
    "#69452b",
  ],
]

export const defaultThemeId = (tone: Tone) =>
  tone === "light" ? "rabit-white" : "rabit-black"

function makePreset(
  [
    id,
    name,
    appearance,
    collection,
    background,
    surface,
    foreground,
    textSecondary,
    primary,
  ]: Palette,
  style?: BrandPalette[4],
): Preset {
  const defaults = id === defaultThemeId(appearance)
  const highContrast = id.startsWith("high-contrast")
  const accentInk = style?.accentInk ?? primary
  const primaryForeground = style?.accentInk
    ? foreground
    : appearance === "dark"
      ? background
      : "#ffffff"
  const colors = defaults
    ? {}
    : {
        background,
        surface,
        foreground,
        textSecondary,
        primary,
        primaryForeground,
        headerBackground: surface,
        sidebarBackground: surface,
        sidebarForeground: foreground,
        backgroundSecondary: surface,
        inputBackground: surface,
        textMuted: textSecondary,
        focusRing: accentInk,
        ...(highContrast
          ? {
              border: textSecondary,
              borderStrong: textSecondary,
              borderInner: textSecondary,
              inputBorder: textSecondary,
            }
          : {}),
        ...(collection === brandCollection
          ? {
              codeBackground: surface,
              codeForeground: foreground,
              textLink: accentInk,
              tocIndicator: accentInk,
            }
          : {}),
      }
  const family = style?.family
  const headingFamily = style?.heading ?? family
  const bodyFont = family ? Object.freeze({ family }) : undefined
  const headingFont = headingFamily
    ? Object.freeze({ family: headingFamily })
    : undefined

  return Object.freeze({
    $schema: "rabit-theme-v1",
    version: 1,
    id,
    name,
    appearance,
    collection,
    baseTheme: defaultThemeId(appearance),
    palette: Object.freeze([
      background,
      surface,
      foreground,
      textSecondary,
      primary,
    ]),
    colors: Object.freeze(colors),
    ...(id === "nord" ||
    id === "dracula" ||
    id === "github-dark" ||
    id === "github-light"
      ? { syntaxPreset: id }
      : {}),
    ...(highContrast ? { syntaxPreset: "high-contrast" as const } : {}),
    ...(collection === brandCollection
      ? { syntax: Object.freeze({ keyword: accentInk }) }
      : {}),
    ...(bodyFont || headingFont
      ? {
          fonts: Object.freeze({
            ...(bodyFont ? { interface: bodyFont, reading: bodyFont } : {}),
            ...(headingFont
              ? { heading: headingFont, marketing: headingFont }
              : {}),
          }),
        }
      : {}),
    ...(style?.radius !== undefined
      ? { surfaces: Object.freeze({ radius: style.radius }) }
      : {}),
  })
}

export const builtInThemes: readonly Preset[] = Object.freeze([
  ...palettes.map((palette) => makePreset(palette)),
  ...brandPalettes.map(([id, name, appearance, colors, style]) =>
    makePreset(
      ["brand-" + id, name, appearance, brandCollection, ...colors],
      style,
    ),
  ),
])

const byId = new Map(builtInThemes.map((theme) => [theme.id, theme]))

export function preset(id: string) {
  return byId.get(id)
}

export function exportableTheme(theme: RabitTheme): RabitTheme {
  const builtIn = preset(theme.id)
  if (!builtIn) return theme
  return {
    $schema: builtIn.$schema,
    version: builtIn.version,
    id: builtIn.id,
    name: builtIn.name,
    appearance: builtIn.appearance,
    baseTheme: builtIn.baseTheme,
    colors: builtIn.colors,
    fonts: builtIn.fonts,
    syntaxPreset: builtIn.syntaxPreset,
    syntax: builtIn.syntax,
    surfaces: builtIn.surfaces,
  }
}

export function editable(theme: RabitTheme, name = theme.name) {
  const { id, $schema, version, appearance, ...rest } = theme
  const base = preset(id)
  return base
    ? ({
        $schema,
        version,
        id: `local-${crypto.randomUUID()}`,
        name,
        appearance,
        baseTheme: id,
        ...(base.fonts ? { fonts: structuredClone(base.fonts) } : {}),
        ...(base.surfaces ? { surfaces: { ...base.surfaces } } : {}),
      } satisfies RabitTheme)
    : {
        ...rest,
        $schema,
        version,
        id: `local-${crypto.randomUUID()}`,
        name,
        appearance,
      }
}

export const syntaxPalettes: Record<
  NonNullable<RabitTheme["syntaxPreset"]>,
  RabitTheme["syntax"]
> = {
  rabit: {},
  nord: {
    keyword: "#81a1c1",
    string: "#a3be8c",
    number: "#b48ead",
    comment: "#9aa9bd",
    function: "#88c0d0",
    type: "#8fbcbb",
  },
  dracula: {
    keyword: "#ff79c6",
    string: "#f1fa8c",
    number: "#bd93f9",
    comment: "#a2abd3",
    function: "#50fa7b",
    type: "#8be9fd",
  },
  "github-dark": {
    keyword: "#ff7b72",
    string: "#a5d6ff",
    number: "#79c0ff",
    comment: "#8b949e",
    function: "#d2a8ff",
    type: "#ffa657",
  },
  "github-light": {
    keyword: "#a40e26",
    string: "#032f62",
    number: "#044289",
    comment: "#57606a",
    function: "#6639ba",
    type: "#953800",
  },
  "high-contrast": {
    keyword: "#0082ab",
    string: "#39804b",
    number: "#a65d00",
    comment: "#767676",
    function: "#8e5bd1",
    type: "#0082ab",
  },
}
