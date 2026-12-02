export type BinarySearchMode =
  | "standard"
  | "first"
  | "last"
  | "all"
  | "lower-bound"
  | "upper-bound"

export type BinarySearchImplementation = "iterative" | "recursive"

export type BinaryBoundaryConvention = "inclusive" | "half-open"

export type BinarySearchDirection =
  | "match"
  | "left"
  | "right"
  | "keep-left"
  | "advance-right"

export type BinarySearchResult =
  | {
      mode: "standard" | "first" | "last"
      found: boolean
      index: number
    }
  | {
      mode: "all"
      found: boolean
      indices: number[]
      firstIndex: number
      lastIndex: number
    }
  | {
      mode: "lower-bound" | "upper-bound"
      insertionIndex: number
    }

export interface BinarySearchHistoryEntry {
  iteration: number
  stepIndex: number
  phase: "single" | "first" | "last"
  convention: BinaryBoundaryConvention
  range: [number, number]
  low: number
  high: number
  mid: number
  value: number
  target: number
  decision: BinarySearchDirection
  remainingBefore: number
  eliminatedCount: number
  note: string
}

export type BinarySearchVisualStatus =
  | "ready"
  | "initializing"
  | "comparing"
  | "matched"
  | "eliminating"
  | "found"
  | "not-found"
  | "insertion-found"

export interface BinarySearchVisualizationState {
  mode: BinarySearchMode
  implementation: BinarySearchImplementation
  convention: BinaryBoundaryConvention
  target: number
  low: number
  high: number
  mid: number | null
  midValue: number | null
  initialCount: number
  remainingCount: number
  eliminatedCount: number
  activeRange: [number, number]
  eliminatedIndices: number[]
  probedIndices: number[]
  matchingIndices: number[]
  candidateIndex: number | null
  insertionIndex: number | null
  boundaryPhase: "single" | "first" | "last" | "materialize" | "done"
  firstPhaseResult: number | null
  firstPhaseProbes: number
  lastPhaseResult: number | null
  lastPhaseProbes: number
  comparisonResult: BinarySearchDirection | null
  status: BinarySearchVisualStatus
  result: BinarySearchResult | null
  history: BinarySearchHistoryEntry[]
  variant?: string
}
