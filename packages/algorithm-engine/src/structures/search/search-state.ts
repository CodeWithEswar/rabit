export type LinearSearchMode = "first" | "last" | "all"

export type LinearSearchResult =
  | {
      mode: "first" | "last"
      found: boolean
      index: number
    }
  | {
      mode: "all"
      found: boolean
      indices: number[]
    }

export type SearchVisualStatus =
  | "ready"
  | "initializing"
  | "comparing"
  | "matched"
  | "rejected"
  | "found"
  | "not-found"

export interface SearchStepHistoryEntry {
  stepIndex: number
  index: number
  value: number
  target: number
  matched: boolean
  mode: LinearSearchMode
  latestMatchIndex: number | null
  matchingIndices: number[]
  note: string
}

export interface SearchVisualizationState {
  mode: LinearSearchMode
  target: number
  currentIndex: number | null
  currentValue: number | null
  visitedIndices: number[]
  rejectedIndices: number[]
  matchingIndices: number[]
  latestMatchIndex: number | null
  comparisonResult: boolean | null
  status: SearchVisualStatus
  result: LinearSearchResult | null
  earlyExited: boolean
  history: SearchStepHistoryEntry[]
  variant?: string
}
