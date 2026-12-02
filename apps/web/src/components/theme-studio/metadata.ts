import {
  categories,
  colorTokens,
  diagramTokens,
  fontRoles,
  syntaxScopes,
  type Category,
} from "@/lib/theme/contract"
import { keys, type RabitTheme } from "@/lib/theme/schema"

export type Field =
  | {
      label: string
      path: string
      kind: "color"
      fallback: string
      foreground?: string
    }
  | {
      label: string
      path: string
      kind: "number"
      fallback: number
      min: number
      max: number
      step: number
      unit?: string
    }
  | { label: string; path: string; kind: "switch"; fallback: boolean }
  | {
      label: string
      path: string
      kind: "select"
      fallback: string
      choices: readonly string[]
    }

const color = (label: string, path: string, fallback = "#71717a"): Field => ({
  label,
  path,
  kind: "color",
  fallback,
})
const num = (
  label: string,
  path: string,
  fallback: number,
  min: number,
  max: number,
  step = 1,
  unit?: string,
): Field => ({ label, path, kind: "number", fallback, min, max, step, unit })
const on = (label: string, path: string, fallback = true): Field => ({
  label,
  path,
  kind: "switch",
  fallback,
})
const select = (
  label: string,
  path: string,
  fallback: string,
  choices: readonly string[],
): Field => ({ label, path, kind: "select", fallback, choices })

const pixel = (
  label: string,
  path: string,
  value: number,
  min: number,
  max: number,
) => num(label, path, value, min, max, 1, "px")
const scale = (label: string, path: string, value: number, min = 0, max = 1) =>
  num(label, path, value, min, max, 0.01)

export function fieldsFor(category: Category): Field[] {
  const assigned = keys(colorTokens).flatMap((key) => {
    const [label, , group] = colorTokens[key]
    return group === category ? [color(label, "colors." + key)] : []
  })
  const fields: Partial<Record<Category, Field[]>> = {
    surfaces: [
      scale("Elevation", "surfaces.depth", 0.55),
      scale("Bevel intensity", "surfaces.bevelIntensity", 0.76),
    ],
    borders: [
      pixel("Corner radius", "surfaces.radius", 8, 0, 24),
      num("Border width", "surfaces.borderWidth", 1, 0, 3, 0.25, "px"),
    ],
    documentation: [
      pixel("Reading width", "layout.readingWidth", 820, 560, 1120),
      pixel("Sidebar width", "layout.sidebarWidth", 264, 200, 360),
      pixel("Outline width", "layout.tocWidth", 236, 155, 290),
    ],
    markdown: [
      num(
        "Paragraph spacing",
        "layout.paragraphSpacing",
        0.85,
        0.5,
        2,
        0.05,
        "rem",
      ),
      pixel("Table cell padding", "layout.tablePadding", 10, 5, 18),
    ],
    syntax: [
      select("Syntax palette", "syntaxPreset", "rabit", [
        "rabit",
        "nord",
        "dracula",
        "github-dark",
        "github-light",
        "high-contrast",
      ]),
      pixel("Code padding", "layout.codePadding", 12, 8, 28),
      ...keys(syntaxScopes).map((key) =>
        color(key[0]!.toUpperCase() + key.slice(1), "syntax." + key, "#a1a1aa"),
      ),
    ],
    diagrams: keys(diagramTokens).map((key) =>
      color(diagramTokens[key][0], "diagrams." + key),
    ),
    backgrounds: [
      on("Grid", "backgrounds.grid.enabled"),
      pixel("Grid spacing", "backgrounds.grid.size", 24, 12, 72),
      color("Grid lines", "backgrounds.grid.color"),
      scale("Grid opacity", "backgrounds.grid.opacity", 0.1),
      scale("Grid fade", "backgrounds.grid.fade", 0.72),
      on("Dotted matrix", "backgrounds.dots.enabled"),
      pixel("Dot spacing", "backgrounds.dots.spacing", 16, 8, 48),
      num("Dot radius", "backgrounds.dots.radius", 0.85, 0.5, 3, 0.05, "px"),
      color("Dot color", "backgrounds.dots.color"),
      scale("Dot opacity", "backgrounds.dots.opacity", 0.18),
      on("Perspective mesh", "backgrounds.mesh.enabled"),
      color("Mesh color", "backgrounds.mesh.color"),
      scale("Mesh opacity", "backgrounds.mesh.opacity", 0.55),
      on("Animated mesh", "backgrounds.mesh.animated"),
      on("Gradient lighting", "backgrounds.glow.enabled"),
      color("Glow color", "backgrounds.glow.color"),
      scale("Glow intensity", "backgrounds.glow.intensity", 0.09, 0, 0.7),
      num("Glow position", "backgrounds.glow.position", 50, 0, 100, 1, "%"),
    ],
    mascot: [
      color("Fur", "mascot.fill", "#fafafa"),
      color("Outline", "mascot.outline", "#18181b"),
      color("Ear accent", "mascot.ear", "#d4d4d8"),
      color("Accessories", "mascot.accessory", "#52525b"),
      color("Environment", "mascot.environment"),
      color("Ground shadow", "mascot.shadow", "#27272a"),
      on("Idle motion", "mascot.idle"),
    ],
    particles: [
      color("Shader background", "particles.background", "#09090b"),
      color("Primary particles", "particles.primary", "#ffffff"),
      color("Secondary particles", "particles.secondary", "#b080ff"),
      color("Highlight particles", "particles.highlight", "#ffffff"),
      scale("Brightness", "particles.brightness", 1, 0.2, 2),
      scale("Opacity", "particles.opacity", 1, 0.15, 1),
      scale("Pointer intensity", "particles.pointer", 1),
      scale("Glow", "particles.glow", 0.5),
    ],
    scrollbar: [
      pixel("Thumb width", "scrollbar.width", 4, 3, 14),
      pixel("Thumb radius", "scrollbar.radius", 14, 0, 14),
      color("Track", "scrollbar.track", "#18181b"),
      color("Thumb", "scrollbar.thumb", "#3f3f46"),
      color("Hover", "scrollbar.hover"),
      color("Dragging", "scrollbar.active", "#a1a1aa"),
      color("Thumb outline", "scrollbar.border", "#303036"),
      on("Show track", "scrollbar.showTrack"),
      on("Rabit position indicator", "scrollbar.mascot"),
    ],
    cursor: [
      on("Decorative cursor", "cursor.enabled"),
      color("Ring color", "cursor.color", "#a1a1aa"),
      pixel("Ring size", "cursor.size", 24, 12, 44),
      scale("Ring opacity", "cursor.opacity", 1, 0.1, 1),
      color("Spotlight color", "cursor.spotlight", "#ffffff"),
      pixel("Spotlight radius", "cursor.spotlightRadius", 160, 40, 320),
      scale("Spotlight intensity", "cursor.spotlightIntensity", 0.13),
      on("Magnetic buttons", "cursor.magnet"),
      scale("Magnetic intensity", "cursor.magnetIntensity", 1),
    ],
    motion: [
      select("Motion preset", "motion.preset", "system", [
        "system",
        "reduced",
        "subtle",
        "standard",
        "expressive",
        "disabled",
      ]),
      num("Interface transition", "motion.duration", 180, 80, 380, 5, "ms"),
      num("Section reveal", "motion.reveal", 540, 100, 900, 10, "ms"),
      scale("Spring intensity", "motion.spring", 1, 0.4, 1.6),
      on("Background animation", "motion.background"),
      on("Carousel animation", "motion.carousel"),
      on("Decorative particles", "motion.particles"),
    ],
    layout: [
      select("Density", "layout.density", "comfortable", [
        "compact",
        "comfortable",
        "spacious",
      ]),
      pixel("Card padding", "layout.cardPadding", 16, 10, 30),
    ],
  }
  return [...assigned, ...(fields[category] ?? [])]
}

export const roleFields = (role: keyof typeof fontRoles): Field[] => {
  const [, min, max, size] = fontRoles[role]
  const path = "fonts." + role + "."
  return [
    pixel("Text size", path + "size", size, min, max),
    num(
      "Line height",
      path + "lineHeight",
      role === "reading" ? 1.75 : 1.6,
      1.2,
      2.2,
      0.05,
    ),
    num("Letter spacing", path + "letterSpacing", 0, -1.2, 2, 0.05, "px"),
    ...(role === "code" || role === "inline" || role === "terminal"
      ? [on("Code ligatures", path + "ligatures", false)]
      : []),
  ]
}

export function getProperty(theme: RabitTheme, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (parent, key) =>
        parent && typeof parent === "object" && Object.hasOwn(parent, key)
          ? (parent as Record<string, unknown>)[key]
          : undefined,
      theme,
    )
}

export function editProperty(theme: RabitTheme, path: string, value: unknown) {
  function update(source: unknown, keys: string[]): object {
    const [key, ...rest] = keys
    const next = { ...(source as object) } as Record<string, unknown>
    if (rest.length) {
      const child = update(next[key!], rest)
      if (Object.keys(child).length) next[key!] = child
      else delete next[key!]
    } else if (value === undefined) delete next[key!]
    else next[key!] = value
    return next
  }
  return update(theme, path.split(".")) as RabitTheme
}

export const categoryName = (category: Category) =>
  categories.find(([id]) => id === category)?.[1] ?? "Overview"
export const optionTitle = (value: string) =>
  value
    .split("-")
    .map((segment) => segment[0]?.toUpperCase() + segment.slice(1))
    .join(" ")
