export type TernarySearchMode = "any-match" | "first-occurrence"

export type TernarySearchPhase =
  | "ready"
  | "calculating-midpoints"
  | "checking-first-midpoint"
  | "checking-second-midpoint"
  | "selecting-partition"
  | "updating-boundaries"
  | "recording-match"
  | "completed"

export type TernaryPartitionSelection =
  | "left"
  | "middle"
  | "right"
  | "match"
  | "first-occurrence-left"
  | "coinciding-stop"

export interface TernaryPartitionBounds {
  left: [number, number] | null
  middle: [number, number] | null
  right: [number, number] | null
  leftCount: number
  middleCount: number
  rightCount: number
}

export interface TernaryPartitionHistoryEntry {
  id: string
  stepIndex: number
  iteration: number
  low: number
  high: number
  mid1: number
  mid2: number
  decision: "Left" | "Middle" | "Right" | "Match" | "Continue left" | "Stop"
}

export interface TernarySearchHistoryEntry {
  id: string
  stepIndex: number
  stage: "midpoints" | "probe" | "partition" | "match" | "boundary" | "result"
  index: number | null
  value: number | null
  summary: string
  detail: string
}

export interface TernaryComparisonPath {
  id: string
  iteration: number
  index: number
  role: "mid1" | "mid2"
  value: number
  outcome: "equal" | "less" | "greater"
}

export type TernaryTerminationReason =
  | "empty-array"
  | "match-found"
  | "first-occurrence-confirmed"
  | "coinciding-miss"
  | "range-exhausted"

export interface TernarySearchResult {
  found: boolean
  index: number
  mode: TernarySearchMode
  terminationReason: TernaryTerminationReason
}

export interface TernarySearchVisualizationState {
  target: number
  mode: TernarySearchMode
  arrayLength: number
  phase: TernarySearchPhase
  iteration: number
  low: number
  high: number
  third: number | null
  mid1: number | null
  mid2: number | null
  activeProbe: "mid1" | "mid2" | null
  activeProbeIndex: number | null
  cachedValue1: number | null
  cachedValue2: number | null
  midpointsCoincide: boolean
  secondProbeSkipped: boolean
  activeRange: [number, number] | null
  partitions: TernaryPartitionBounds
  lastDecision: TernaryPartitionSelection | null
  comparisonText: string | null
  isFirstOccurrenceContinuation: boolean
  eliminatedIndices: number[]
  inspectedIndices: number[]
  uniqueInspectedIndices: number[]
  provisionalMatchIndex: number | null
  terminationReason: TernaryTerminationReason | null
  result: TernarySearchResult | null
  comparisonPaths: TernaryComparisonPath[]
  partitionHistory: TernaryPartitionHistoryEntry[]
  history: TernarySearchHistoryEntry[]
}
