export type CombSortPhase =
  | "initialization"
  | "gap-reduction"
  | "gap-traversal"
  | "final-convergence"
  | "completed"

export type CombTerminationReason =
  | "trivial-input"
  | "gap-one-no-swaps"

export interface CombGapCalculation {
  previousGap: number
  shrinkFactor: number
  rawQuotient: number
  flooredValue: number
  nextGap: number
}

export interface CombPassSummary {
  passIndex: number
  gap: number
  comparisons: number
  swaps: number
  writes: number
  adjacentSwaps: number
  nonAdjacentSwaps: number
  totalSwapDistance: number
  swappedInPass: boolean
  valuesBefore: number[]
  valuesAfter: number[]
  itemIdsAfter: string[]
  stepIndex: number
}

export interface CombSortState {
  shrinkFactor: number
  initialGap: number
  gap: number
  previousGap: number | null
  i: number | null
  j: number | null
  passIndex: number
  swappedInPass: boolean
  completedPasses: number
  completedGapOnePasses: number
  gapReductions: number
  distinctExecutedGaps: number[]
  executedGaps: number[]
  adjacentSwaps: number
  nonAdjacentSwaps: number
  totalSwapDistance: number
  maxExecutedGap: number
  comparingIndices: [number, number] | null
  swappingIndices: [number, number] | null
  lastCalculation: CombGapCalculation | null
  pendingStartValues: number[]
  currentPassComparisons: number
  currentPassSwaps: number
  currentPassWrites: number
  currentPassAdjacentSwaps: number
  currentPassNonAdjacentSwaps: number
  currentPassSwapDistance: number
  passHistory: CombPassSummary[]
  convergenceStatus: string | null
  terminationReason: CombTerminationReason | null
  phase: CombSortPhase
}
