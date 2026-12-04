export type KadaneMode =
  | "maximum-subarray"
  | "minimum-subarray"
  | "maximum-circular-subarray"

export type KadaneVariant =
  | "space-optimized"
  | "dp-table"
  | "prefix-minimum"
  | "divide-and-conquer"
  | "quadratic-brute-force"
  | "cubic-brute-force"

export type SubarrayPolicy = "nonempty" | "allow-empty"

export type KadanePhase =
  | "INITIALIZATION"
  | "TRANSITION"
  | "DP_WRITE"
  | "CIRCULAR_CANDIDATES"
  | "DIVIDE_CONQUER"
  | "PREFIX_MINIMUM"
  | "BRUTE_FORCE"
  | "COMPLETED"

export type KadaneDecision = "initialize" | "restart" | "extend"

export interface KadaneWindowRange {
  start: number
  endExclusive: number
}

export interface LinearSubarrayResult {
  sum: number
  start: number
  endExclusive: number
  length: number
}

export interface CircularSubarrayResult {
  sum: number
  start: number
  length: number
  wraps: boolean
  segments: KadaneWindowRange[]
  excludedRange: KadaneWindowRange | null
}

export interface KadaneHistoryPoint {
  index: number
  value: number
  currentSum: number
  bestSum: number
  decision: KadaneDecision
}

export interface KadaneOperationDetail {
  title: string
  formula: string
  detail: string
  decision: string
  reason?: string
}

export interface KadaneInvariantStatus {
  label: string
  holds: boolean
  detail: string
}

export interface KadaneMetrics {
  elementReads: number
  additions: number
  subtractions: number
  transitionComparisons: number
  globalBestComparisons: number
  restartDecisions: number
  extensionDecisions: number
  bestUpdates: number
  dpWrites: number
  startTableWrites: number
  prefixUpdates: number
  minimumPrefixUpdates: number
  circularEligibilityChecks: number
  finalCandidateComparisons: number
  policyComparisons: number
  candidatesEvaluated: number
  recursiveCalls: number
  peakRecursionDepth: number
}

export interface KadaneCircularViewState {
  totalSum: number | null
  linearMaxSum: number | null
  linearMaxCurrentSum: number | null
  linearMaxCurrentRange: KadaneWindowRange | null
  linearMaxRange: KadaneWindowRange | null
  linearMinSum: number | null
  linearMinCurrentSum: number | null
  linearMinCurrentRange: KadaneWindowRange | null
  linearMinRange: KadaneWindowRange | null
  complementSum: number | null
  complementRejected: boolean
  complementSegments: KadaneWindowRange[]
  excludedRange: KadaneWindowRange | null
  wraps: boolean
}

export interface KadanePrefixMinimumViewState {
  prefixSum: number
  minimumPrefix: number
  minimumIndex: number
  boundaryJ: number | null
  candidateSum: number | null
}

export interface KadaneRecursionViewState {
  activeRange: KadaneWindowRange | null
  mid: number | null
  leftResult: LinearSubarrayResult | null
  rightResult: LinearSubarrayResult | null
  crossingResult: LinearSubarrayResult | null
  selectedResult: LinearSubarrayResult | null
  callStack: Array<{ lo: number; hi: number; depth: number }>
}

export interface KadaneVisualizationState {
  mode: KadaneMode
  variant: KadaneVariant
  subarrayPolicy: SubarrayPolicy
  phase: KadanePhase
  values: number[]
  activeIndex: number | null
  dependencyIndex: number | null
  currentSum: number | null
  currentRange: KadaneWindowRange | null
  bestSum: number | null
  bestRange: KadaneWindowRange | null
  restartCandidate: number | null
  extendCandidate: number | null
  decision: KadaneDecision | null
  historyPoints: KadaneHistoryPoint[]
  dpTable: Array<number | null>
  startsTable: Array<number | null>
  circularState: KadaneCircularViewState | null
  prefixMinState: KadanePrefixMinimumViewState | null
  recursionState: KadaneRecursionViewState | null
  invariant: KadaneInvariantStatus | null
  lastOperationDetails: KadaneOperationDetail | null
  metrics: KadaneMetrics
  linearResult: LinearSubarrayResult | null
  circularResult: CircularSubarrayResult | null
  summary: string | null
}
