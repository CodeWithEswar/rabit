export type InterpolationSearchMode = "any-match" | "first-occurrence"

export type InterpolationSearchPhase =
  | "ready"
  | "checking-range"
  | "checking-boundaries"
  | "estimating-position"
  | "probing"
  | "updating-boundaries"
  | "continuing-first-occurrence"
  | "completed"

export type InterpolationDistributionKind =
  | "uniform-arithmetic"
  | "seeded-uniform"
  | "quadratic-growth"
  | "exponential-growth"
  | "clustered-values"
  | "large-gaps"
  | "duplicate-heavy"
  | "all-equal"
  | "negative-values"
  | "skewed-tail"
  | "target-below-min"
  | "target-above-max"
  | "target-absent-between"
  | "single-element"
  | "empty-array"
  | "custom"

export interface InterpolationFormulaSnapshot {
  iteration: number
  low: number
  high: number
  lowValue: number | null
  highValue: number | null
  target: number
  valueDifference: number | null
  indexSpan: number
  numerator: number | null
  denominator: number | null
  fractionalOffset: number | null
  continuousPosition: number | null
  estimatedOffset: number | null
  estimatedPosition: number | null
  stage:
    | "idle"
    | "boundaries-read"
    | "range-passed"
    | "equal-boundaries"
    | "numerator-computed"
    | "denominator-computed"
    | "position-estimated"
    | "probed"
  equalBoundaryExplanation: string | null
}

export interface InterpolationSearchComparison {
  index: number
  value: number
  target: number
  operator: "<" | ">" | "==="
  passed: boolean
  stage:
    | "lower-bound"
    | "upper-bound"
    | "equal-boundaries"
    | "probe-equality"
    | "probe-ordering"
}

export type InterpolationTerminationReason =
  | "match-found"
  | "first-occurrence-confirmed"
  | "equal-boundaries"
  | "target-below-min"
  | "target-above-max"
  | "interval-exhausted"
  | "empty-array"

export interface InterpolationSearchResult {
  found: boolean
  index: number
  mode: InterpolationSearchMode
  terminationReason: InterpolationTerminationReason
}

export interface InterpolationSearchHistoryEntry {
  id: string
  stepIndex: number
  iteration: number
  low: number
  high: number
  lowValue: number | null
  highValue: number | null
  rangeCheckText: string
  equalBoundaries: boolean | null
  numerator: number | null
  denominator: number | null
  estimatedPosition: number | null
  continuousPosition: number | null
  probeValue: number | null
  comparisonText: string
  outcomeText: string
}

export interface InterpolationSearchVisualizationState {
  target: number
  mode: InterpolationSearchMode
  arrayLength: number
  phase: InterpolationSearchPhase
  iteration: number
  low: number | null
  high: number | null
  lowValue: number | null
  highValue: number | null
  position: number | null
  continuousPosition: number | null
  probeValue: number | null
  bestMatchIndex: number | null
  probedIndices: number[]
  eliminatedIndices: number[]
  eliminatedIntervals: Array<{ start: number; end: number }>
  formula: InterpolationFormulaSnapshot | null
  activeComparison: InterpolationSearchComparison | null
  terminationReason: InterpolationTerminationReason | null
  result: InterpolationSearchResult | null
  history: InterpolationSearchHistoryEntry[]
}
