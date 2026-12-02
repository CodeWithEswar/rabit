import Color from "colorjs.io"
import { semanticDependencies } from "./dependencies"
import { contrast, themeColor } from "./resolver"
import { normalizeColor, type RabitTheme, type ThemeColor } from "./schema"

export interface ContrastCheckPair {
  id: string
  label: string
  foregroundToken: string
  backgroundToken: string
  foregroundHex: string
  backgroundHex: string
  ratio: number
  requiredRatio: number
  kind: "text" | "non_text"
  passed: boolean
  severity: "pass" | "warning" | "error"
  suggestion?: {
    token: string
    suggestedHex: string
    projectedRatio: number
  }
}

export interface ThemeAccessibilityReport {
  themeId: string
  themeName: string
  appearance: "light" | "dark"
  totalPairs: number
  passingCount: number
  failingCount: number
  hasCriticalFailures: boolean
  pairs: ContrastCheckPair[]
  disclaimer: string
}

function tokenToThemeColor(tokenPath: string): ThemeColor | null {
  if (!tokenPath.startsWith("colors.")) return null
  return tokenPath.slice("colors.".length) as ThemeColor
}

function computeAdjustedColor(
  fgHex: string,
  bgHex: string,
  minRatio: number,
  canvasHex: string,
): { hex: string; ratio: number } | null {
  try {
    const fg = new Color(fgHex).to("oklch")
    const bgLum = new Color(bgHex).to("srgb").luminance
    const moveLighter = bgLum < 0.35
    let bestHex: string | null = null
    let bestRatio = contrast(fgHex, bgHex, canvasHex)

    for (let step = 1; step <= 40; step++) {
      const l = fg.coords[0] ?? 0.5
      const nextL = moveLighter
        ? Math.min(0.99, l + step * 0.025)
        : Math.max(0.02, l - step * 0.025)
      const candidate = new Color("oklch", [
        nextL,
        fg.coords[1] ?? 0,
        Number.isFinite(fg.coords[2]) ? fg.coords[2]! : 0,
      ])
        .to("srgb")
        .toGamut()
        .toString({ format: "hex", collapse: false })
      const nextRatio = contrast(candidate, bgHex, canvasHex)
      if (nextRatio > bestRatio) {
        bestRatio = nextRatio
        bestHex = normalizeColor(candidate) ?? candidate
      }
      if (nextRatio >= minRatio) {
        return {
          hex: normalizeColor(candidate) ?? candidate,
          ratio: Number(nextRatio.toFixed(2)),
        }
      }
    }

    return bestHex
      ? { hex: bestHex, ratio: Number(bestRatio.toFixed(2)) }
      : null
  } catch {
    return null
  }
}

export function evaluateThemeAccessibility(
  theme: RabitTheme,
  options: { targetMultiplier?: number } = {},
): ThemeAccessibilityReport {
  const multiplier = options.targetMultiplier ?? 1
  const canvasHex = themeColor(theme, "background")
  const pairs: ContrastCheckPair[] = []

  for (const dep of semanticDependencies) {
    const fgKey = tokenToThemeColor(dep.foregroundToken)
    const bgKey = tokenToThemeColor(dep.backgroundToken)
    if (!fgKey || !bgKey) continue

    const fgHex = themeColor(theme, fgKey)
    const bgHex = themeColor(theme, bgKey)
    const rawRatio = contrast(fgHex, bgHex, canvasHex)
    const ratio = Number(rawRatio.toFixed(2))
    const required = Number((dep.minRatio * multiplier).toFixed(2))
    const passed = ratio >= required
    const severity: ContrastCheckPair["severity"] = passed
      ? "pass"
      : dep.id === "canvas-primary-text" ||
          dep.id === "primary-button" ||
          dep.id === "input-text" ||
          dep.id === "focus-indicator"
        ? "error"
        : "warning"

    let suggestion: ContrastCheckPair["suggestion"]
    if (!passed) {
      const fix = computeAdjustedColor(fgHex, bgHex, required, canvasHex)
      if (fix) {
        suggestion = {
          token: dep.foregroundToken,
          suggestedHex: fix.hex,
          projectedRatio: fix.ratio,
        }
      }
    }

    pairs.push({
      id: dep.id,
      label: dep.label,
      foregroundToken: dep.foregroundToken,
      backgroundToken: dep.backgroundToken,
      foregroundHex: fgHex,
      backgroundHex: bgHex,
      ratio,
      requiredRatio: required,
      kind: dep.kind,
      passed,
      severity,
      ...(suggestion ? { suggestion } : {}),
    })
  }

  const passingCount = pairs.filter((pair) => pair.passed).length
  const failingCount = pairs.length - passingCount
  const hasCriticalFailures = pairs.some((pair) => pair.severity === "error")

  return {
    themeId: theme.id,
    themeName: theme.name,
    appearance: theme.appearance,
    totalPairs: pairs.length,
    passingCount,
    failingCount,
    hasCriticalFailures,
    pairs,
    disclaimer:
      "Color contrast validation measures WCAG 2.1 luminance ratios for semantic token pairs; full WCAG compliance also depends on keyboard focus, semantics, and zoom.",
  }
}

export function suggestAccessibilityFixes(
  theme: RabitTheme,
  options: { targetMultiplier?: number } = {},
): {
  report: ThemeAccessibilityReport
  proposedColors: Partial<Record<ThemeColor, string>>
  fixCount: number
} {
  const report = evaluateThemeAccessibility(theme, options)
  const proposedColors: Partial<Record<ThemeColor, string>> = {}

  for (const pair of report.pairs) {
    if (!pair.passed && pair.suggestion) {
      const key = tokenToThemeColor(pair.suggestion.token)
      if (key && !proposedColors[key]) {
        proposedColors[key] = pair.suggestion.suggestedHex
      }
    }
  }

  return {
    report,
    proposedColors,
    fixCount: Object.keys(proposedColors).length,
  }
}
