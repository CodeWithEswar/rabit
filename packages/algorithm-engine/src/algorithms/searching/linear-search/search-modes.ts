import type {
  LinearSearchMode,
  LinearSearchResult,
} from "../../../structures/search/search-state"

export type { LinearSearchMode, LinearSearchResult }

export interface LinearSearchModeMeta {
  id: LinearSearchMode
  label: string
  shortLabel: string
  description: string
  earlyTermination: boolean
}

export const LINEAR_SEARCH_MODES: readonly LinearSearchModeMeta[] = [
  {
    id: "first",
    label: "First occurrence",
    shortLabel: "First",
    description:
      "Scans left to right and returns the smallest matching index immediately, terminating early.",
    earlyTermination: true,
  },
  {
    id: "last",
    label: "Last occurrence",
    shortLabel: "Last",
    description:
      "Scans forward through all n elements, updating lastMatch whenever a[i] === target, then returns the final index or -1.",
    earlyTermination: false,
  },
  {
    id: "all",
    label: "All occurrences",
    shortLabel: "All",
    description:
      "Scans all n elements left to right and records every matching index in strictly increasing order.",
    earlyTermination: false,
  },
] as const

export function normalizeLinearSearchMode(
  modeOrVariant?: string,
): LinearSearchMode {
  if (modeOrVariant === "last" || modeOrVariant === "all") {
    return modeOrVariant
  }
  return "first"
}

export function getLinearSearchModeMeta(
  mode: LinearSearchMode,
): LinearSearchModeMeta {
  return (
    LINEAR_SEARCH_MODES.find((entry) => entry.id === mode) ??
    LINEAR_SEARCH_MODES[0]!
  )
}
