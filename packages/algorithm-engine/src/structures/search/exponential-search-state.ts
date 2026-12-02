export type ExponentialSearchMode = "any-match" | "first-occurrence"

export type ExponentialSearchPhase =
  | "ready"
  | "checking-first-element"
  | "expanding-range"
  | "discovering-candidate-range"
  | "binary-search"
  | "completed"

export interface ExponentialExpansionStep {
  step: number
  bound: number
  previousBound: number | null
  inBounds: boolean
  value: number | null
  comparisonText: string
  passedToNext: boolean
  nextBound: number | null
}

export interface ExponentialBinaryChildState {
  low: number
  high: number
  mid: number | null
  midValue: number | null
  probedIndices: number[]
  bestMatchIndex: number | null
  activeRange: [number, number] | null
  comparisonText: string | null
}

export type ExponentialTerminationReason =
  | "initial-match"
  | "target-below-min"
  | "empty-array"
  | "empty-candidate-interval"
  | "match-found"
  | "first-occurrence-confirmed"
  | "interval-exhausted"

export interface ExponentialSearchResult {
  found: boolean
  index: number
  mode: ExponentialSearchMode
  terminationReason: ExponentialTerminationReason
}

export interface ExponentialSearchHistoryEntry {
  id: string
  stepIndex: number
  stage: "initial" | "expansion" | "candidate" | "binary" | "result"
  index: number | null
  value: number | null
  summary: string
  detail: string
}

export interface ExponentialSearchVisualizationState {
  target: number
  mode: ExponentialSearchMode
  arrayLength: number
  phase: ExponentialSearchPhase
  initialProbeDone: boolean
  initialProbeMatch: boolean | null
  currentBound: number | null
  previousValidBound: number | null
  stoppingBound: number | null
  outOfBoundsStop: boolean
  doublings: number
  expansionIndices: number[]
  expansionHistory: ExponentialExpansionStep[]
  candidateRange: [number, number] | null
  candidateSize: number
  binaryChild: ExponentialBinaryChildState | null
  inspectedIndices: number[]
  uniqueInspectedIndices: number[]
  eliminatedIndices: number[]
  bestMatchIndex: number | null
  terminationReason: ExponentialTerminationReason | null
  result: ExponentialSearchResult | null
  history: ExponentialSearchHistoryEntry[]
}
