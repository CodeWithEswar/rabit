import type { ArrayItemState } from "../../core/contracts"

export type DNFMode = "sort-three-values" | "partition-around-pivot"

export type DNFVariant = "canonical" | "counting-overwrite" | "stable-buckets"

export type DNFPhase =
  | "initial"
  | "inspect"
  | "compare"
  | "swap"
  | "commit"
  | "completed"

export interface DNFWindowRange {
  start: number
  endExclusive: number
}

export interface DNFResult {
  lessRange: DNFWindowRange
  equalRange: DNFWindowRange
  greaterRange: DNFWindowRange
  lessCount: number
  equalCount: number
  greaterCount: number
}

export interface DNFMetrics {
  iterations: number
  classificationReads: number
  swapReads: number
  totalReads: number
  writes: number
  lessComparisons: number
  equalityComparisons: number
  totalValueComparisons: number
  pointerComparisons: number
  loopEvaluations: number
  physicalSwaps: number
  skippedSelfSwaps: number
  lessCount: number
  equalCount: number
  greaterCount: number
  lowIncrements: number
  midIncrements: number
  highDecrements: number
  remainingUnknown: number
  countIncrements: number
  auxBucketSlots: number
}

export interface DNFOperationDetail {
  title: string
  formula: string
  detail: string
  decision: string
}

export interface DNFInvariantStatus {
  holds: boolean
  label: string
  detail: string
  checks: Array<{ label: string; holds: boolean; detail: string }>
}

export interface DNFVisualizationState {
  mode: DNFMode
  variant: DNFVariant
  initialValues: number[]
  elements: ArrayItemState[]
  elementTags: Record<string, string>
  pivot: number
  low: number
  mid: number
  high: number
  activeElementId: string | null
  activeIndex: number | null
  activeValue: number | null
  classification: "less" | "equal" | "greater" | null
  phase: DNFPhase
  swapInfo: { a: number; b: number; skipped: boolean; note: string } | null
  countingBuckets: [number, number, number] | null
  stableBuckets: {
    less: ArrayItemState[]
    equal: ArrayItemState[]
    greater: ArrayItemState[]
  } | null
  invariant: DNFInvariantStatus | null
  lastOperationDetails: DNFOperationDetail | null
  metrics: DNFMetrics
  result: DNFResult | null
  summary: string | null
}
