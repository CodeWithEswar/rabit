import type { AvatarMode, AvatarPalette } from "./types"

export const darkAvatarPalettes: readonly AvatarPalette[] = [
  {
    id: "zinc",
    mode: "dark",
    background: "#18181b",
    foreground: "#f4f4f5",
    muted: "#71717a",
  },
  {
    id: "graphite",
    mode: "dark",
    background: "#161618",
    foreground: "#e4e4e7",
    muted: "#52525b",
  },
  {
    id: "charcoal",
    mode: "dark",
    background: "#111113",
    foreground: "#fafafa",
    muted: "#63636e",
  },
  {
    id: "silver",
    mode: "dark",
    background: "#1f1f23",
    foreground: "#f4f4f5",
    muted: "#a1a1aa",
  },
  {
    id: "neutral-white",
    mode: "dark",
    background: "#09090b",
    foreground: "#ffffff",
    muted: "#71717a",
  },
] as const

export const lightAvatarPalettes: readonly AvatarPalette[] = [
  {
    id: "paper",
    mode: "light",
    background: "#f4f4f5",
    foreground: "#18181b",
    muted: "#71717a",
  },
  {
    id: "soft-zinc",
    mode: "light",
    background: "#fafafa",
    foreground: "#27272a",
    muted: "#71717a",
  },
  {
    id: "slate-gray",
    mode: "light",
    background: "#e4e4e7",
    foreground: "#09090b",
    muted: "#52525b",
  },
  {
    id: "graphite-light",
    mode: "light",
    background: "#ececef",
    foreground: "#18181b",
    muted: "#63636e",
  },
  {
    id: "neutral-black",
    mode: "light",
    background: "#ffffff",
    foreground: "#09090b",
    muted: "#52525b",
  },
] as const

function parseHexColor(color: string): [number, number, number] | null {
  const trimmed = color.trim()
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed)
  if (!match) return null
  const raw = match[1]!
  const hex =
    raw.length === 3
      ? `${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`
      : raw
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ]
}

function relativeLuminance(rgb: readonly [number, number, number]): number {
  const channels = rgb.map((value) => {
    const linear = value / 255
    return linear <= 0.03928
      ? linear / 12.92
      : ((linear + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!
}

/** Computes WCAG 2.x contrast ratio between two hex colors, or 0 if invalid. */
export function computeHexContrast(first: string, second: string): number {
  const a = parseHexColor(first)
  const b = parseHexColor(second)
  if (!a || !b) return 0
  const l1 = relativeLuminance(a)
  const l2 = relativeLuminance(b)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export function isValidHexColor(color: string): boolean {
  return parseHexColor(color) !== null
}

/** Deterministically selects one of the curated monochrome palettes for a mode. */
export function selectAvatarPalette(
  seed: string,
  mode: AvatarMode = "dark",
): AvatarPalette {
  const list = mode === "light" ? lightAvatarPalettes : darkAvatarPalettes
  const byte = Number.parseInt(seed.slice(10, 12), 16)
  const index = Number.isFinite(byte) ? byte % list.length : 0
  return list[index]!
}

/**
 * Resolves a safe, contrast-verified avatar palette. Falls back to the
 * deterministic monochrome palette if candidate custom theme colors fail contrast.
 */
export function resolveSafeAvatarPalette(options: {
  seed: string
  mode: AvatarMode
  background?: string
  foreground?: string
  muted?: string
}): AvatarPalette {
  const fallback = selectAvatarPalette(options.seed, options.mode)
  const { background, foreground, muted } = options

  if (
    !background ||
    !foreground ||
    !isValidHexColor(background) ||
    !isValidHexColor(foreground)
  ) {
    return fallback
  }

  if (computeHexContrast(background, foreground) < 4.5) {
    return fallback
  }

  const safeMuted =
    muted &&
    isValidHexColor(muted) &&
    computeHexContrast(background, muted) >= 2.4
      ? muted
      : fallback.muted

  return {
    id: `custom-${options.mode}`,
    mode: options.mode,
    background,
    foreground,
    muted: safeMuted,
  }
}
