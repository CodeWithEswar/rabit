import type { ArrayItemState } from "../../core/contracts"

export type SweepDirection = "forward" | "backward"

export type CocktailTerminationReason =
  | "no-swaps-forward"
  | "no-swaps-backward"
  | "boundaries-converged"
  | "trivial-input"

export interface SweepSnapshot {
  sweepIndex: number
  cycleIndex: number
  direction: SweepDirection
  leftAtStart: number
  rightAtStart: number
  leftAfter: number
  rightAfter: number
  beforeValues: number[]
  afterValues: number[]
  beforeItemIds: string[]
  afterItemIds: string[]
  comparisons: number
  swaps: number
  writes: number
  terminatedEarly: boolean
  stepIndex: number
}

export interface ElementMovementRecord {
  itemId: string
  initialIndex: number
  value: number
  forwardMoves: number
  backwardMoves: number
  totalDistanceMoved: number
}

export interface CocktailSortState {
  left: number
  right: number
  activeI: number | null
  direction: SweepDirection | null
  sweepIndex: number
  cycleIndex: number
  swappedInSweep: boolean
  comparingIndices: [number, number] | null
  swappingIndices: [number, number] | null
  completedForwardSweeps: number
  completedBackwardSweeps: number
  completedSweeps: number
  completedCycles: number
  directionReversals: number
  boundaryMovements: number
  currentSweepComparisons: number
  currentSweepSwaps: number
  currentSweepWrites: number
  settledPrefixCount: number
  settledSuffixCount: number
  terminationReason: CocktailTerminationReason | null
  sweepHistory: SweepSnapshot[]
  movementByItemId: Record<string, ElementMovementRecord>
  pendingStartValues: number[]
  pendingStartItemIds: string[]
  phase:
    | "idle"
    | "forward-sweep"
    | "backward-sweep"
    | "comparing"
    | "swapping"
    | "boundary-update"
    | "reversing"
    | "early-exit"
    | "completed"
  lastSettledBoundaryIndex: number | null
  initialSlots: ArrayItemState[]
}
