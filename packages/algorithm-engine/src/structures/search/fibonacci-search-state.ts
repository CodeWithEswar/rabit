export type FibonacciSearchMode = "any-match" | "first-occurrence"

export type FibonacciSearchPhase =
  | "ready"
  | "generating-fibonacci"
  | "initializing-window"
  | "calculating-probe"
  | "comparing"
  | "reducing-window"
  | "checking-final-candidate"
  | "completed"

export interface FibonacciSequenceStep {
  step: number
  prev2: number
  prev1: number
  nextValue: number
  sequenceIndex: number
}

export interface FibonacciPartitionHistoryEntry {
  id: string
  stepIndex: number
  stepLabel: string
  fibM2: number
  fibM1: number
  fibM: number
  offset: number
  direction: "initial" | "right" | "left" | "left-first-occurrence"
  probeIndex: number | null
  probeValue: number | null
}

export interface FibonacciProbeDetails {
  offset: number
  fibM2: number
  fibM1: number
  fibM: number
  rawIndex: number
  maxIndex: number
  clampedIndex: number
  wasClamped: boolean
  value: number | null
}

export type FibonacciTerminationReason =
  | "empty-array"
  | "match-found"
  | "final-candidate-match"
  | "first-occurrence-confirmed"
  | "range-exhausted"

export interface FibonacciSearchResult {
  found: boolean
  index: number
  mode: FibonacciSearchMode
  terminationReason: FibonacciTerminationReason
}

export interface FibonacciSearchHistoryEntry {
  id: string
  stepIndex: number
  stage: "fibonacci" | "window" | "probe" | "partition" | "final" | "result"
  index: number | null
  value: number | null
  summary: string
  detail: string
}

export interface FibonacciSearchVisualizationState {
  target: number
  mode: FibonacciSearchMode
  arrayLength: number
  phase: FibonacciSearchPhase
  sequence: number[]
  generationSteps: FibonacciSequenceStep[]
  fibM2: number
  fibM1: number
  fibM: number
  initialFibM: number
  offset: number
  activeRange: [number, number] | null
  currentProbe: FibonacciProbeDetails | null
  lastDirection: "right" | "left" | "left-first-occurrence" | "match" | null
  comparisonText: string | null
  finalCandidateIndex: number | null
  finalCandidateValue: number | null
  finalCandidateSkippedReason: string | null
  inspectedIndices: number[]
  uniqueInspectedIndices: number[]
  eliminatedIndices: number[]
  bestMatchIndex: number | null
  terminationReason: FibonacciTerminationReason | null
  result: FibonacciSearchResult | null
  partitionHistory: FibonacciPartitionHistoryEntry[]
  history: FibonacciSearchHistoryEntry[]
}
