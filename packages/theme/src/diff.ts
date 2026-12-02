import { colorTokens } from "./contract"
import { normalizeColor, type RabitTheme } from "./schema"

export type DiffOperation = "added" | "updated" | "removed"

export interface ThemeChange {
  path: string
  group: string
  label: string
  operation: DiffOperation
  previousValue: unknown
  proposedValue: unknown
  valueType: "color" | "number" | "boolean" | "string" | "font"
}

function inferGroup(path: string): { group: string; label: string } {
  const parts = path.split(".")
  const root = parts[0] ?? "theme"
  if (root === "colors") {
    const key = parts[1] as keyof typeof colorTokens | undefined
    if (key && Object.hasOwn(colorTokens, key)) {
      const [label, , category] = colorTokens[key]
      return { group: category, label }
    }
    return { group: "colors", label: parts[1] ?? path }
  }
  if (root === "fonts") {
    return {
      group: "typography",
      label: `${parts[1] ?? "font"} ${parts[2] ?? ""}`.trim(),
    }
  }
  if (root === "surfaces") {
    return { group: "surfaces", label: parts[1] ?? "surface" }
  }
  if (root === "layout") {
    return { group: "workspace", label: parts[1] ?? "layout" }
  }
  if (root === "motion") {
    return { group: "motion", label: parts[1] ?? "motion" }
  }
  if (root === "syntax") {
    return { group: "syntax", label: parts[1] ?? "syntax" }
  }
  return { group: root, label: parts.slice(1).join(".") || root }
}

function inferValueType(path: string, val: unknown): ThemeChange["valueType"] {
  if (typeof val === "boolean") return "boolean"
  if (typeof val === "number") return "number"
  if (path.startsWith("fonts.")) return "font"
  if (
    typeof val === "string" &&
    (path.startsWith("colors.") ||
      path.startsWith("syntax.") ||
      path.startsWith("diagrams.") ||
      Boolean(normalizeColor(val)))
  ) {
    return "color"
  }
  return "string"
}

function normalizeComparable(val: unknown): unknown {
  if (typeof val === "string") {
    return normalizeColor(val) ?? val
  }
  return val
}

function flattenTheme(
  obj: Record<string, unknown>,
  prefix = "",
  out = new Map<string, unknown>(),
): Map<string, unknown> {
  for (const [key, value] of Object.entries(obj)) {
    if (
      key === "$schema" ||
      key === "version" ||
      key === "collection" ||
      key === "palette" ||
      key === "id"
    )
      continue
    const path = prefix ? `${prefix}.${key}` : key
    if (value === undefined) continue
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      flattenTheme(value as Record<string, unknown>, path, out)
    } else {
      out.set(path, value)
    }
  }
  return out
}

export function computeThemeDiff(
  before: Partial<RabitTheme> | Record<string, unknown>,
  after: Partial<RabitTheme> | Record<string, unknown>,
): ThemeChange[] {
  const beforeFlat = flattenTheme(before as Record<string, unknown>)
  const afterFlat = flattenTheme(after as Record<string, unknown>)
  const allPaths = Array.from(
    new Set([...beforeFlat.keys(), ...afterFlat.keys()]),
  ).sort()

  const changes: ThemeChange[] = []
  for (const path of allPaths) {
    const prev = beforeFlat.get(path)
    const next = afterFlat.get(path)
    const normPrev = normalizeComparable(prev)
    const normNext = normalizeComparable(next)
    if (normPrev === normNext) continue

    const { group, label } = inferGroup(path)
    const valueType = inferValueType(path, next ?? prev)

    if (prev === undefined && next !== undefined) {
      changes.push({
        path,
        group,
        label,
        operation: "added",
        previousValue: null,
        proposedValue: next,
        valueType,
      })
    } else if (prev !== undefined && next === undefined) {
      changes.push({
        path,
        group,
        label,
        operation: "removed",
        previousValue: prev,
        proposedValue: null,
        valueType,
      })
    } else {
      changes.push({
        path,
        group,
        label,
        operation: "updated",
        previousValue: prev ?? null,
        proposedValue: next ?? null,
        valueType,
      })
    }
  }

  return changes
}
