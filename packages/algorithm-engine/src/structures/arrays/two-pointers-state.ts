export type TwoPointerMode =
  | "opposite-direction"
  | "same-direction"
  | "pair-sum"
  | "triplet-sum"
  | "array-reversal"
  | "palindrome"
  | "remove-duplicates"
  | "remove-element"
  | "move-zeroes"
  | "merge-sorted"
  | "sorted-intersection"
  | "sorted-squares"
  | "container-water"
  | "trapping-rain-water"
  | "cycle-detection"

export type TwoPointersPhase =
  | "INITIALIZATION"
  | "PREPROCESSING"
  | "TRAVERSAL"
  | "CYCLE_SEARCH"
  | "CYCLE_ENTRY"
  | "CYCLE_LENGTH"
  | "COMPACTION"
  | "CLEARING_TAIL"
  | "MERGING"
  | "COMPLETED"

export type TwoPointerRole =
  | "left"
  | "right"
  | "slow"
  | "fast"
  | "read"
  | "write"
  | "anchor"
  | "sourceA"
  | "sourceB"
  | "destination"
  | "tortoise"
  | "hare"

export type TwoPointerPositions = Record<TwoPointerRole, number | null>

export interface TwoPointersMetrics {
  reads: number
  writes: number
  comparisons: number
  swaps: number
  pointerMovements: number
  additions: number
  subtractions: number
  multiplications: number
  successorReads: number
  duplicateSkips: number
  bestUpdates: number
  eliminatedElements: number
  retainedLength: number
  preprocessingOps: number
}

export interface TwoPointerOperationDetail {
  title: string
  formula: string
  detail: string
  decision: string
}

export interface TwoPointerInvariantStatus {
  label: string
  holds: boolean
  detail: string
}

export interface CandidateEliminationEntry {
  step: number
  anchorIndex: number | null
  left: number
  right: number
  leftValue: number
  rightValue: number
  combinedValue: number
  outcome: "match" | "too-small" | "too-large" | "water-check" | "skip-duplicate"
  eliminatedSide: "left" | "right" | "both" | "none"
}

export interface TwoPointersCycleResult {
  hasCycle: boolean
  meetingIndex: number | null
  entryIndex: number | null
  cycleLength: number | null
  visitedTrail: number[]
}

export interface TwoPointersWaterResult {
  bestArea: number
  bestContainer: [number, number] | null
  totalWater: number
  waterPerPosition: number[]
}

export interface TwoPointersResultSummary {
  mode: TwoPointerMode
  summary: string
  formula: string
  foundMatch: boolean
  outputValues: number[]
  foundPairs: [number, number][]
  originalMappedPairs: [number, number][]
  foundTriplets: [number, number, number][]
  retainedLength: number | null
  isPalindrome: boolean | null
  cycleResult: TwoPointersCycleResult | null
  waterResult: TwoPointersWaterResult | null
}

export interface TwoPointersVisualizationState {
  mode: TwoPointerMode
  phase: TwoPointersPhase
  originalValues: number[]
  values: number[]
  arrayB: number[]
  outputValues: (number | null)[]
  textInput: string
  normalizedChars: string[]
  originalIndices: number[]
  sortedByPreprocessing: boolean
  nextIndices: number[]
  cycleStartIndex: number
  target: number
  removeTargetValue: number
  mergeDirection: "forward" | "backward"
  intersectionMode: "unique" | "multiset"
  reversalStrategy: "iterative" | "recursive"
  palindromeNormalize: boolean
  findAllMatches: boolean
  uniqueTriplets: boolean
  retainedLength: number | null
  pointers: TwoPointerPositions
  activePair: [number, number] | null
  eliminatedIndices: number[]
  matchedIndices: number[]
  finalizedIndices: number[]
  duplicateSkippedIndices: number[]
  foundPairs: [number, number][]
  foundTriplets: [number, number, number][]
  candidateGrid: CandidateEliminationEntry[]
  currentSum: number | null
  bestArea: number
  bestContainer: [number, number] | null
  currentArea: number | null
  leftMax: number
  rightMax: number
  leftMaxArr: (number | null)[]
  rightMaxArr: (number | null)[]
  waterPerPosition: (number | null)[]
  totalWater: number
  hasCycle: boolean | null
  cycleMeetingIndex: number | null
  cycleEntryIndex: number | null
  cycleLength: number | null
  visitedCycleIndices: number[]
  isPalindrome: boolean | null
  mismatchPair: [number, number] | null
  invariant: TwoPointerInvariantStatus | null
  lastOperationDetails: TwoPointerOperationDetail | null
  metrics: TwoPointersMetrics
  result: TwoPointersResultSummary | null
}
