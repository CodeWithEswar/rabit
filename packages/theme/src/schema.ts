import Color from "colorjs.io"
import { z } from "zod"
import { colorTokens, diagramTokens, fontRoles, syntaxScopes } from "./contract"

export const maxThemeBytes = 192_000
export const appearanceSchema = z.enum(["light", "dark"])
export type Tone = z.infer<typeof appearanceSchema>
export const keys = <T extends object>(object: T) =>
  Object.keys(object) as Extract<keyof T, string>[]

const colorInput =
  /^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|oklch)\([\d\w.%+\-/\s,]+\))$/i

export function normalizeColor(value: string): string | undefined {
  const input = value.trim()
  if (input.length > 96 || !colorInput.test(input)) return
  try {
    const color = new Color(input).to("srgb").toGamut()
    if (!color.coords.every(Number.isFinite) || !Number.isFinite(color.alpha))
      return
    const parts = [...color.coords, color.alpha].map((value) =>
      Math.round(Math.max(0, Math.min(1, value ?? 0)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    return "#" + parts.slice(0, parts[3] === "ff" ? 3 : 4).join("")
  } catch {
    return undefined
  }
}

const bounded = (min: number, max: number) => z.number().min(min).max(max)
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/)
const name = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine(
    (value) =>
      Array.from(value).every(
        (character) =>
          character.charCodeAt(0) >= 32 &&
          character !== "<" &&
          character !== ">",
      ),
    "Enter a theme name without markup or control characters.",
  )
const color = z
  .string()
  .max(96)
  .transform((value, context) => {
    const normalized = normalizeColor(value)
    if (normalized) return normalized
    context.addIssue({
      code: "custom",
      message: "Enter a valid HEX, RGB, HSL, or OKLCH color.",
    })
    return z.NEVER
  })
const colors = <K extends string>(values: readonly K[]) =>
  z.partialRecord(z.enum(values), color)

function fontSlot(role: keyof typeof fontRoles) {
  const [, min, max] = fontRoles[role]
  return z
    .strictObject({
      family: id.optional(),
      size: bounded(min, max).optional(),
      weight: bounded(100, 900).optional(),
      lineHeight: bounded(1.2, 2.2).optional(),
      letterSpacing: bounded(-1.2, 2).optional(),
      ligatures: z.boolean().optional(),
    })
    .optional()
}

const fontSlots = Object.fromEntries(
  keys(fontRoles).map((role) => [role, fontSlot(role)]),
) as Record<keyof typeof fontRoles, ReturnType<typeof fontSlot>>

export const themeSchema = z.strictObject({
  $schema: z.literal("rabit-theme-v1"),
  version: z.literal(1),
  id,
  name,
  appearance: appearanceSchema,
  baseTheme: id,
  colors: colors(keys(colorTokens)).optional(),
  fonts: z.strictObject(fontSlots).optional(),
  syntaxPreset: z
    .enum([
      "rabit",
      "nord",
      "dracula",
      "github-dark",
      "github-light",
      "high-contrast",
    ])
    .optional(),
  syntax: colors(keys(syntaxScopes)).optional(),
  diagrams: colors(keys(diagramTokens)).optional(),
  surfaces: z
    .strictObject({
      radius: bounded(0, 24).optional(),
      borderWidth: bounded(0, 3).optional(),
      bevelIntensity: bounded(0, 1).optional(),
      depth: bounded(0, 1).optional(),
    })
    .optional(),
  backgrounds: z
    .strictObject({
      grid: z
        .strictObject({
          enabled: z.boolean().optional(),
          size: bounded(12, 72).optional(),
          opacity: bounded(0, 1).optional(),
          color: color.optional(),
          fade: bounded(0, 1).optional(),
        })
        .optional(),
      dots: z
        .strictObject({
          enabled: z.boolean().optional(),
          spacing: bounded(8, 48).optional(),
          radius: bounded(0.5, 3).optional(),
          opacity: bounded(0, 1).optional(),
          color: color.optional(),
        })
        .optional(),
      mesh: z
        .strictObject({
          enabled: z.boolean().optional(),
          opacity: bounded(0, 1).optional(),
          color: color.optional(),
          animated: z.boolean().optional(),
        })
        .optional(),
      glow: z
        .strictObject({
          enabled: z.boolean().optional(),
          intensity: bounded(0, 0.7).optional(),
          color: color.optional(),
          position: bounded(0, 100).optional(),
        })
        .optional(),
    })
    .optional(),
  mascot: z
    .strictObject({
      fill: color.optional(),
      outline: color.optional(),
      ear: color.optional(),
      accessory: color.optional(),
      environment: color.optional(),
      shadow: color.optional(),
      idle: z.boolean().optional(),
    })
    .optional(),
  particles: z
    .strictObject({
      background: color.optional(),
      primary: color.optional(),
      secondary: color.optional(),
      highlight: color.optional(),
      brightness: bounded(0.2, 2).optional(),
      opacity: bounded(0.15, 1).optional(),
      pointer: bounded(0, 1).optional(),
      glow: bounded(0, 1).optional(),
    })
    .optional(),
  scrollbar: z
    .strictObject({
      width: bounded(3, 14).optional(),
      radius: bounded(0, 14).optional(),
      track: color.optional(),
      thumb: color.optional(),
      hover: color.optional(),
      active: color.optional(),
      border: color.optional(),
      mascot: z.boolean().optional(),
      showTrack: z.boolean().optional(),
    })
    .optional(),
  cursor: z
    .strictObject({
      enabled: z.boolean().optional(),
      color: color.optional(),
      size: bounded(12, 44).optional(),
      opacity: bounded(0.1, 1).optional(),
      spotlight: color.optional(),
      spotlightRadius: bounded(40, 320).optional(),
      spotlightIntensity: bounded(0, 1).optional(),
      magnet: z.boolean().optional(),
      magnetIntensity: bounded(0, 1).optional(),
    })
    .optional(),
  motion: z
    .strictObject({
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
      duration: bounded(80, 380).optional(),
      reveal: bounded(100, 900).optional(),
      spring: bounded(0.4, 1.6).optional(),
      background: z.boolean().optional(),
      carousel: z.boolean().optional(),
      particles: z.boolean().optional(),
    })
    .optional(),
  layout: z
    .strictObject({
      density: z.enum(["compact", "comfortable", "spacious"]).optional(),
      readingWidth: bounded(560, 1120).optional(),
      sidebarWidth: bounded(200, 360).optional(),
      tocWidth: bounded(155, 290).optional(),
      paragraphSpacing: bounded(0.5, 2).optional(),
      codePadding: bounded(8, 28).optional(),
      tablePadding: bounded(5, 18).optional(),
      cardPadding: bounded(10, 30).optional(),
    })
    .optional(),
})

export type RabitTheme = z.infer<typeof themeSchema>
export type ThemeColor = keyof typeof colorTokens

export function readThemeJson(source: string): unknown {
  if (
    source.length > maxThemeBytes ||
    new TextEncoder().encode(source).length > maxThemeBytes
  )
    throw new Error("Theme files must be under 192 KB.")
  return JSON.parse(source, (key, value: unknown) => {
    if (key === "__proto__" || key === "constructor" || key === "prototype")
      throw new Error("This document contains an unsupported property.")
    return value
  })
}

export function migrateTheme(value: unknown): unknown {
  if (
    !value ||
    typeof value !== "object" ||
    !("version" in value) ||
    value.version !== 0
  )
    return value
  return { ...value, version: 1, $schema: "rabit-theme-v1" }
}

export function validateTheme(value: unknown) {
  return themeSchema.safeParse(migrateTheme(value))
}

export function themeJson(theme: RabitTheme) {
  return JSON.stringify(theme, null, 2)
}

export const editorSchema = z.toJSONSchema(themeSchema, {
  io: "input",
  unrepresentable: "any",
})
