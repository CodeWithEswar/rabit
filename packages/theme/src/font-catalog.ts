import { fontRoles } from "./contract"

export type FontCategory = "sans" | "mono" | "serif"
export type FontRoleId = keyof typeof fontRoles

export type FontCatalogEntry = {
  id: string
  name: string
  category: FontCategory
  family: string
  fallback: string
  source: "bundled" | "local"
  variable: boolean
  weights: readonly number[]
  italic: boolean
  ligatures: boolean
  license?: string
  available: boolean
  roles: readonly FontRoleId[]
}

const fallback = {
  sans: "system-ui, sans-serif",
  mono: "ui-monospace, monospace",
  serif: "ui-serif, Georgia, serif",
} as const

function rolesForCategory(category: FontCategory): readonly FontRoleId[] {
  if (category === "mono") {
    return ["code", "inline", "terminal", "metadata"]
  }
  if (category === "serif") {
    return ["reading", "heading", "marketing"]
  }
  return ["interface", "reading", "heading", "marketing", "metadata"]
}

const bundledMeta: readonly Omit<
  FontCatalogEntry,
  "family" | "fallback" | "source" | "available" | "roles"
>[] = [
  {
    id: "cascadia-code",
    name: "Cascadia Code",
    category: "mono",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700],
    italic: true,
    ligatures: true,
    license: "OFL-1.1",
  },
  {
    id: "dm-sans",
    name: "DM Sans",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "fira-code",
    name: "Fira Code",
    category: "mono",
    variable: true,
    weights: [300, 400, 500, 600, 700],
    italic: false,
    ligatures: true,
    license: "OFL-1.1",
  },
  {
    id: "inconsolata",
    name: "Inconsolata",
    category: "mono",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "inter",
    name: "Inter",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "jetbrains-mono",
    name: "JetBrains Mono",
    category: "mono",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800],
    italic: true,
    ligatures: true,
    license: "OFL-1.1",
  },
  {
    id: "literata",
    name: "Literata",
    category: "serif",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "lora",
    name: "Lora",
    category: "serif",
    variable: true,
    weights: [400, 500, 600, 700],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "manrope",
    name: "Manrope",
    category: "sans",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "merriweather",
    name: "Merriweather",
    category: "serif",
    variable: true,
    weights: [300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "noto-serif",
    name: "Noto Serif",
    category: "serif",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "outfit",
    name: "Outfit",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "plus-jakarta-sans",
    name: "Plus Jakarta Sans",
    category: "sans",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "roboto-mono",
    name: "Roboto Mono",
    category: "mono",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700],
    italic: true,
    ligatures: false,
    license: "Apache-2.0",
  },
  {
    id: "sora",
    name: "Sora",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "source-code-pro",
    name: "Source Code Pro",
    category: "mono",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "source-sans-3",
    name: "Source Sans 3",
    category: "sans",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "source-serif-4",
    name: "Source Serif 4",
    category: "serif",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "space-grotesk",
    name: "Space Grotesk",
    category: "sans",
    variable: true,
    weights: [300, 400, 500, 600, 700],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "work-sans",
    name: "Work Sans",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "ibm-plex-mono",
    name: "IBM Plex Mono",
    category: "mono",
    variable: false,
    weights: [300, 400, 500, 600, 700],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "ibm-plex-sans",
    name: "IBM Plex Sans",
    category: "sans",
    variable: false,
    weights: [300, 400, 500, 600, 700],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
  {
    id: "space-mono",
    name: "Space Mono",
    category: "mono",
    variable: false,
    weights: [400, 700],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
  },
]

const coreFonts: readonly FontCatalogEntry[] = [
  {
    id: "geist-sans",
    name: "Geist Sans",
    category: "sans",
    family: "var(--font-geist-sans)",
    fallback: fallback.sans,
    source: "bundled",
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    variable: true,
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
    available: true,
    roles: rolesForCategory("sans"),
  },
  {
    id: "geist-mono",
    name: "Geist Mono",
    category: "mono",
    family: "var(--font-geist-mono)",
    fallback: fallback.mono,
    source: "bundled",
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    variable: true,
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
    available: true,
    roles: rolesForCategory("mono"),
  },
  ...(["sans", "mono", "serif"] as const).map((category) => ({
    id: "system-" + category,
    name: {
      sans: "System UI",
      mono: "System Monospace",
      serif: "System Serif",
    }[category],
    category,
    family: fallback[category],
    fallback: fallback[category],
    source: "local" as const,
    weights: [400, 500, 600, 700],
    variable: false,
    italic: true,
    ligatures: false,
    available: true,
    roles: rolesForCategory(category),
  })),
]

export const fontCatalog: readonly FontCatalogEntry[] = [
  ...coreFonts,
  ...bundledMeta.map((item) => ({
    ...item,
    family: `"Rabit ${item.id}"`,
    fallback: fallback[item.category],
    source: "bundled" as const,
    available: true,
    roles: rolesForCategory(item.category),
  })),
]

const catalogMap = new Map(fontCatalog.map((item) => [item.id, item]))

export function getFontCatalogEntry(id: string): FontCatalogEntry | null {
  return catalogMap.get(id) ?? null
}

export const fontPairings = [
  ["Rabit default", "geist-sans", "geist-sans", "geist-mono"],
  ["Developer focus", "inter", "inter", "jetbrains-mono"],
  ["Technical editorial", "ibm-plex-sans", "source-serif-4", "ibm-plex-mono"],
  ["Modern engineering", "manrope", "source-sans-3", "fira-code"],
  ["Deep reading", "inter", "literata", "source-code-pro"],
  ["Minimal system", "system-sans", "system-sans", "system-mono"],
] as const
