export const PIVOT_STRATEGIES = [
  "last",
  "first",
  "middle",
  "random",
  "median-of-three",
  "three-way",
] as const

export type PivotStrategy = (typeof PIVOT_STRATEGIES)[number]

export interface PivotStrategyMeta {
  id: PivotStrategy
  label: string
  rule: string
  behavior: "deterministic" | "seeded"
  summary: string
}

export const PIVOT_STRATEGY_METADATA: Readonly<
  Record<PivotStrategy, PivotStrategyMeta>
> = {
  last: {
    id: "last",
    label: "Last element",
    rule: "pivotIndex = hi - 1",
    behavior: "deterministic",
    summary:
      "No pivot-selection comparisons; already in Lomuto storage position, but degrades to Θ(n²) on ascending, descending, or all-equal inputs.",
  },
  first: {
    id: "first",
    label: "First element",
    rule: "pivotIndex = lo -> swap to hi - 1",
    behavior: "deterministic",
    summary:
      "Selects the subrange head and relocates it to hi - 1 when lo < hi - 1; also degenerates to Θ(n²) on sorted or reverse-sorted inputs.",
  },
  middle: {
    id: "middle",
    label: "Middle element",
    rule: "pivotIndex = lo + floor((hi - lo - 1) / 2)",
    behavior: "deterministic",
    summary:
      "Picks the middle index (not the statistical median value) and relocates it to hi - 1; balances monotonic inputs well without guaranteeing balance on adversarial orders.",
  },
  random: {
    id: "random",
    label: "Random (seeded)",
    rule: "Uniformly sampled in [lo, hi) using deterministic PRNG seed",
    behavior: "seeded",
    summary:
      "Achieves expected Θ(n log n) comparisons on distinct keys regardless of input order; two-way Lomuto partitioning still degrades on all-equal arrays.",
  },
  "median-of-three": {
    id: "median-of-three",
    label: "Median of three",
    rule: "Median value of {lo, middle, hi - 1} candidates",
    behavior: "deterministic",
    summary:
      "Compares first, middle, and last candidates before partitioning to avoid extreme pivots on sorted inputs, though adversarial Θ(n²) inputs remain possible.",
  },
  "three-way": {
    id: "three-way",
    label: "Three-way (DNF)",
    rule: "Partition into [lo, low) < pivot, [low, mid) == pivot, [mid, hi) > pivot",
    behavior: "deterministic",
    summary:
      "Uses Dutch National Flag 3-way partitioning around A[lo] to isolate all duplicate pivot keys in [low, mid) and skip them during recursion, achieving Θ(n) on constant or duplicate-heavy arrays.",
  },
}

export interface PivotCandidateInfo {
  index: number
  value: number
  role: "first" | "middle" | "last" | "random"
  itemId: string
}

export type QuickSortPartitionPhase =
  | "selecting-pivot"
  | "relocating-pivot"
  | "scanning"
  | "comparing"
  | "swapping"
  | "placing-pivot"
  | "completed"

export interface QuickSortPartitionState {
  frameId: string
  strategy: PivotStrategy
  lo: number
  hi: number
  pivotElementId: string
  pivotValue: number
  pivotIndex: number
  selectedCandidateIndex: number
  candidates: PivotCandidateInfo[]
  i: number
  j: number | null
  phase: QuickSortPartitionPhase
  finalizedPivotIndex: number | null
  scanExhausted: boolean
}

export interface CompletedPartitionEntry {
  stepIndex: number
  frameId: string
  depth: number
  strategy: PivotStrategy
  lo: number
  hi: number
  pivotValue: number
  pivotElementId: string
  pivotIndex: number
  leftSize: number
  rightSize: number
  balanceScore: number
  comparisons: number
  swaps: number
}

export interface PartitionInvariantStatus {
  checkedAtStep: number
  boundaryKind: "initialized" | "step" | "scan-complete" | "partition-complete"
  leftPartitionOk: boolean
  rightPartitionOk: boolean
  unprocessedIntact: boolean
  pivotIdentityPreserved: boolean
  pivotExcludedFromChildren: boolean
  message: string
}
