import type { ArrayItemState } from "../../core/contracts"

export type GapSequenceStrategy =
  | "shell"
  | "knuth"
  | "hibbard"
  | "ciura"
  | "custom"

export interface GapGroup {
  remainder: number
  indices: number[]
  sorted: boolean
}

export interface GapPassSnapshot {
  gap: number
  passIndex: number
  totalGapPasses: number
  comparisons: number
  shifts: number
  writes: number
  insertions: number
  totalShiftDistance: number
  maxShiftDistance: number
  values: number[]
  itemIds: string[]
  gapSortedVerified: boolean
  stepIndex: number
}

export type ShellSortPhase =
  | "idle"
  | "sequence-ready"
  | "gap-pass"
  | "extracting-key"
  | "comparing-gap"
  | "shifting-gap"
  | "inserting-key"
  | "gap-pass-completed"
  | "completed"

export interface ShellSortState {
  strategy: GapSequenceStrategy
  gapSequence: number[]
  completedGaps: number[]
  currentGap: number | null
  currentGapIndex: number
  totalGapPasses: number
  outerI: number | null
  scanJ: number | null
  compareLeftIndex: number | null
  compareRightIndex: number | null
  activeGroup: number | null
  groups: GapGroup[]
  heldKey: ArrayItemState | null
  holeIndex: number | null
  insertionIndex: number | null
  shiftFrom: number | null
  shiftTo: number | null
  completedGapPasses: number
  completedInsertions: number
  currentGapComparisons: number
  currentGapShifts: number
  currentGapWrites: number
  currentGapInsertions: number
  currentGapShiftDistance: number
  totalShiftDistance: number
  maxShiftDistance: number
  passHistory: GapPassSnapshot[]
  phase: ShellSortPhase
  gapSortedVerified: boolean
}
