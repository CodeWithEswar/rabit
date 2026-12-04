import type { ArrayItemState } from "../../core/contracts"
import type { ArraySlot } from "./array-storage"

export type ReversalStrategy = "iterative" | "recursive" | "out-of-place"

export type ReversalRangeMode =
  | {
      kind: "full"
    }
  | {
      kind: "partial"
      start: number
      end: number
    }

export type ReversalPhase =
  | "INITIALIZATION"
  | "VALIDATING"
  | "CONDITION_CHECK"
  | "SWAP_CAPTURE_TEMP"
  | "SWAP_READ_RIGHT"
  | "SWAP_WRITE_LEFT"
  | "SWAP_WRITE_RIGHT"
  | "SWAP_COMPLETED"
  | "ADVANCING_POINTERS"
  | "CENTER_FINALIZED"
  | "RECURSIVE_ENTER"
  | "RECURSIVE_BASE_CASE"
  | "RECURSIVE_RETURN"
  | "OUTPUT_ALLOCATED"
  | "OUTPUT_MAPPING"
  | "OUTPUT_WRITING"
  | "COMPLETED"

export interface ReversalSwapArc {
  left: number
  right: number
  leftValue: number
  rightValue: number
  completedAtStep: number
}

export interface ReversalOperationDetails {
  phase: ReversalPhase
  label: string
  formula?: string
  detail: string
  leftIndex?: number | null
  rightIndex?: number | null
  readIndex?: number | null
  writeIndex?: number | null
  tempValue?: number | null
  sourceIndex?: number | null
  targetIndex?: number | null
}

export interface ReversalHistoryRow {
  stepIndex: number
  phase: ReversalPhase
  operation: string
  leftPointer: string
  rightPointer: string
  tempValue: string
  activeRange: string
  explanation: string
}

export interface ReversalResult {
  status: "reversed" | "trivial"
  strategy: ReversalStrategy
  rangeMode: ReversalRangeMode
  start: number
  end: number
  spanLength: number
  originalArray: number[]
  reversedArray: number[]
  swaps: number
  reads: number
  writes: number
  auxiliaryWrites: number
  tempAssignments: number
  conditionEvaluations: number
  pointerUpdates: number
  finalizedElements: number
  recursiveCalls: number
  maxRecursionDepth: number
  logicalLength: number
  capacity: number
}

export interface ArrayReversalVisualizationState {
  storage: ArraySlot[]
  originalStorage: ArraySlot[]
  outputStorage: ArraySlot[] | null
  originalValues: number[]
  logicalLength: number
  capacity: number
  strategy: ReversalStrategy
  rangeMode: ReversalRangeMode
  rangeStart: number
  rangeEnd: number
  spanLength: number
  phase: ReversalPhase
  leftPointer: number | null
  rightPointer: number | null
  activeSourceIndex: number | null
  activeOutputIndex: number | null
  pointersCrossed: boolean
  pointersMet: boolean
  tempItem: ArrayItemState | null
  swapStage:
    | "idle"
    | "captured-temp"
    | "read-right"
    | "wrote-left"
    | "wrote-right"
    | "completed"
  activePair: [number, number] | null
  duplicateSlotIndices: number[]
  finalizedIndices: number[]
  centerIndex: number | null
  swapArcs: ReversalSwapArc[]
  completedSwaps: number
  expectedSwaps: number
  lastOperationDetails: ReversalOperationDetails | null
  history: ReversalHistoryRow[]
  result: ReversalResult | null
}
