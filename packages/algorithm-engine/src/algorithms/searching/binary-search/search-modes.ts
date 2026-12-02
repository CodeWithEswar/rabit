import type {
  BinaryBoundaryConvention,
  BinarySearchImplementation,
  BinarySearchMode,
  BinarySearchResult,
} from "../../../structures/search/binary-search-state"

export type {
  BinaryBoundaryConvention,
  BinarySearchImplementation,
  BinarySearchMode,
  BinarySearchResult,
}

export interface BinarySearchModeMeta {
  id: BinarySearchMode
  label: string
  shortLabel: string
  convention: BinaryBoundaryConvention
  description: string
  supportsRecursive: boolean
}

export const BINARY_SEARCH_MODES: readonly BinarySearchModeMeta[] = [
  {
    id: "standard",
    label: "Standard search",
    shortLabel: "Standard",
    convention: "inclusive",
    description:
      "Inclusive [low, high] binary search returning any matching midpoint index immediately or -1 if absent.",
    supportsRecursive: true,
  },
  {
    id: "first",
    label: "First occurrence",
    shortLabel: "First",
    convention: "inclusive",
    description:
      "Records matching candidates and shrinks high = mid - 1 to locate the leftmost equal element.",
    supportsRecursive: false,
  },
  {
    id: "last",
    label: "Last occurrence",
    shortLabel: "Last",
    convention: "inclusive",
    description:
      "Records matching candidates and advances low = mid + 1 to locate the rightmost equal element.",
    supportsRecursive: false,
  },
  {
    id: "all",
    label: "All occurrences",
    shortLabel: "All",
    convention: "inclusive",
    description:
      "Executes left-boundary search then right-boundary search to materialize every matching index [first..last] in O(log n + k).",
    supportsRecursive: false,
  },
  {
    id: "lower-bound",
    label: "Lower bound (>= target)",
    shortLabel: "Lower bound",
    convention: "half-open",
    description:
      "Half-open [low, high) search returning the first index whose element is >= target (or array.length).",
    supportsRecursive: false,
  },
  {
    id: "upper-bound",
    label: "Upper bound (> target)",
    shortLabel: "Upper bound",
    convention: "half-open",
    description:
      "Half-open [low, high) search returning the first index whose element is strictly > target (or array.length).",
    supportsRecursive: false,
  },
] as const

export interface BinarySearchImplementationMeta {
  id: BinarySearchImplementation
  label: string
  description: string
}

export const BINARY_SEARCH_IMPLEMENTATIONS: readonly BinarySearchImplementationMeta[] =
  [
    {
      id: "iterative",
      label: "Iterative loop",
      description:
        "Loop-based O(1) auxiliary space search supporting all 6 search modes.",
    },
    {
      id: "recursive",
      label: "Recursive call stack",
      description:
        "Single-branch divide-and-conquer recursion over [low, high] boundaries for standard search (O(log n) stack space).",
    },
  ] as const

export function normalizeBinarySearchMode(
  raw?: string | null,
): BinarySearchMode {
  if (
    raw === "first" ||
    raw === "last" ||
    raw === "all" ||
    raw === "lower-bound" ||
    raw === "upper-bound"
  ) {
    return raw
  }
  if (raw === "standard-recursive") {
    return "standard"
  }
  return "standard"
}

export function normalizeBinarySearchImplementation(
  raw?: string | null,
): BinarySearchImplementation {
  return raw === "recursive" || raw === "standard-recursive"
    ? "recursive"
    : "iterative"
}

export function isSupportedBinarySearchCombination(
  mode: BinarySearchMode,
  implementation: BinarySearchImplementation,
): boolean {
  if (implementation === "iterative") return true
  return mode === "standard"
}

export function getBinarySearchModeMeta(
  mode: BinarySearchMode,
): BinarySearchModeMeta {
  return (
    BINARY_SEARCH_MODES.find((entry) => entry.id === mode) ??
    BINARY_SEARCH_MODES[0]!
  )
}

export function getBinarySearchBoundaryConvention(
  mode: BinarySearchMode,
): BinaryBoundaryConvention {
  return mode === "lower-bound" || mode === "upper-bound"
    ? "half-open"
    : "inclusive"
}
