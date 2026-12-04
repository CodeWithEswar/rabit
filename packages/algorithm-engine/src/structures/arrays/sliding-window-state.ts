export type SlidingWindowMode =
  | "maximum-fixed-sum"
  | "minimum-fixed-sum"
  | "maximum-average"
  | "first-negative"
  | "distinct-count"
  | "maximum-consecutive-ones"
  | "longest-unique-substring"
  | "at-most-k-distinct"
  | "exactly-k-distinct"
  | "minimum-subarray-sum"
  | "permutation-in-string"
  | "find-anagrams"
  | "minimum-window-substring"
  | "character-replacement"
  | "sliding-maximum"
  | "sliding-minimum"

export type SlidingWindowPhase =
  | "INITIALIZATION"
  | "BUILDING_WINDOW"
  | "SLIDING"
  | "EXPANDING"
  | "CONTRACTING"
  | "VALIDATING"
  | "EVALUATING"
  | "COMPLETED"

export type SlidingWindowVariant =
  | "canonical"
  | "frequency-contraction"
  | "last-seen-jump"
  | "exact-frequency"
  | "historical-max"

export interface WindowRange {
  start: number
  endExclusive: number
}

export interface FrequencyEntryState {
  key: string
  count: number
  required?: number
  status?: "required-missing" | "satisfied" | "excess" | "active"
}

export interface DequeEntryView {
  index: number
  value: number
  role: "front" | "back" | "middle"
}

export interface DequeRemovalNote {
  index: number
  value: number
  reason: "expired" | "dominated"
}

export interface SlidingWindowOperationDetail {
  title: string
  formula: string
  detail: string
  decision: string
  transitioning?: boolean
}

export interface SlidingWindowInvariantStatus {
  label: string
  holds: boolean
  detail: string
}

export interface SlidingWindowMetrics {
  elementReads: number
  characterReads: number
  additions: number
  subtractions: number
  divisions: number
  windowExpansions: number
  windowContractions: number
  completeSlides: number
  evaluatedWindows: number
  bestComparisons: number
  bestUpdates: number
  pointerAssignments: number
  pointerDistance: number
  mapReads: number
  mapWrites: number
  mapDeletions: number
  constraintChecks: number
  dequePushes: number
  dequeFrontPops: number
  dequeBackPops: number
  dominanceComparisons: number
  outputWrites: number
  peakLiveFrequencyKeys: number
  peakDequeLength: number
}

export interface SlidingWindowResultSummary {
  mode: SlidingWindowMode
  variant: SlidingWindowVariant
  summary: string
  formula: string
  found: boolean
  bestRange: WindowRange | null
  bestNumericValue: number | null
  bestSubstring: string | null
  outputValues: Array<number | null>
  windowSums?: number[]
  anagramIndices?: number[]
  permutationMatched?: boolean | null
}

export interface SlidingWindowVisualizationState {
  mode: SlidingWindowMode
  variant: SlidingWindowVariant
  phase: SlidingWindowPhase
  isTextMode: boolean
  values: number[]
  symbols: string[]
  patternSymbols: string[]
  windowSize: number
  targetSum: number
  distinctLimit: number
  budgetK: number
  activeRange: WindowRange
  bestRange: WindowRange | null
  incomingIndex: number | null
  outgoingIndex: number | null
  windowValid: boolean
  currentSum: number | null
  bestSum: number | null
  currentAverage: number | null
  bestAverage: number | null
  zeroCount: number | null
  historicalMaxFrequency: number | null
  actualMaxFrequency: number | null
  requiredKinds: number | null
  satisfiedKinds: number | null
  frequencies: FrequencyEntryState[]
  lastSeenMap: Array<{ key: string; index: number }>
  dequeEntries: DequeEntryView[]
  dequeCapacity: number
  recentDequeRemoval: DequeRemovalNote | null
  windowOutputs: Array<number | null>
  windowSums: number[]
  completedWindowCount: number
  invariant: SlidingWindowInvariantStatus | null
  lastOperationDetails: SlidingWindowOperationDetail | null
  metrics: SlidingWindowMetrics
  result: SlidingWindowResultSummary | null
}
