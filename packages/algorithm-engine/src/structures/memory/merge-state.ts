import type { ArrayItemState } from "../../core/contracts"

export type MergeBufferSelection = "left" | "right" | null

export interface MergeComparisonSummary {
  leftValue: number
  rightValue: number
  chooseLeft: boolean
  isTie: boolean
}

export interface ActiveMergeState {
  frameId: string
  lo: number
  mid: number
  hi: number
  leftBuffer: ArrayItemState[]
  rightBuffer: ArrayItemState[]
  i: number
  j: number
  k: number
  selectedSource: MergeBufferSelection
  exhaustedSide: MergeBufferSelection
  writtenOutput: (ArrayItemState | null)[]
  activeComparison: MergeComparisonSummary | null
}

export interface CompletedMergeLevelEntry {
  depth: number
  lo: number
  hi: number
  values: number[]
  stepIndex: number
}
