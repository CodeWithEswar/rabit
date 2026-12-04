import type { ArrayItemState } from "../../core/contracts"
import type {
  ArraySlot,
  ArrayStorageMode,
  RelocationState,
  ShrinkPolicy,
} from "./array-storage"

export type DeletionOperation =
  | {
      kind: "index"
      index: number
    }
  | {
      kind: "value"
      value: number
      occurrence: "first" | "all"
    }

export type DeletionMode = "index" | "first-occurrence" | "all-occurrences"

export type DeletionPositionPreset = "beginning" | "middle" | "end" | "custom"

export type DeletionPhase =
  | "INITIALIZATION"
  | "SEARCHING"
  | "TARGET_FOUND"
  | "REMOVING"
  | "SHIFTING"
  | "COMPACTING"
  | "CLEARING"
  | "LENGTH_UPDATE"
  | "CAPACITY_CHECK"
  | "ALLOCATING"
  | "RELOCATING"
  | "STORAGE_COMMIT"
  | "COMPLETED"
  | "NOT_FOUND"

export interface RemovedElementRecord {
  element: ArrayItemState
  originalIndex: number
  removedAtStep: number
}

export interface DeletionOperationDetails {
  phase: DeletionPhase
  label: string
  formula?: string
  detail: string
  readIndex?: number | null
  writeIndex?: number | null
  sourceIndex?: number | null
  destinationIndex?: number | null
  value?: number | null
}

export interface DeletionHistoryRow {
  stepIndex: number
  phase: DeletionPhase
  readIndex: string
  writeIndex: string
  value: string
  operation: string
  explanation: string
}

export interface DeletionResult {
  status: "deleted" | "not-found"
  updatedArray: number[]
  removedElements: RemovedElementRecord[]
  removedValues: number[]
  originalRemovedIndices: number[]
  removedCount: number
  logicalLength: number
  capacity: number
  originalLength: number
  originalCapacity: number
  operation: DeletionOperation
  storageMode: ArrayStorageMode
  shrinkPolicy: ShrinkPolicy
  shrinkStatus:
    | "not-applicable"
    | "disabled"
    | "above-threshold"
    | "shrunk"
    | "failed"
  shrinkReason?: string
  totalReads: number
  searchReads: number
  removedElementReads: number
  shiftReads: number
  compactionReads: number
  relocationReads: number
  comparisons: number
  totalWrites: number
  shiftWrites: number
  compactionWrites: number
  relocationWrites: number
  shifts: number
  slotClears: number
  relocationCopies: number
  allocationCount: number
  lengthUpdates: number
  capacityUpdates: number
}

export interface ArrayDeletionVisualizationState {
  storage: ArraySlot[]
  originalValues: number[]
  originalLength: number
  logicalLength: number
  pendingLogicalLength: number
  capacity: number
  originalCapacity: number
  operation: DeletionOperation
  storageMode: ArrayStorageMode
  shrinkPolicy: ShrinkPolicy
  phase: DeletionPhase
  readIndex: number | null
  writeIndex: number | null
  sourceIndex: number | null
  destinationIndex: number | null
  activeSearchIndex: number | null
  lastComparedValue: number | null
  lastComparisonMatched: boolean | null
  removedElements: RemovedElementRecord[]
  retainedPrefixLength: number
  shiftedIndices: number[]
  clearedIndices: number[]
  duplicateSlotIndices: number[]
  relocation: RelocationState | null
  shrinkStatus:
    | "not-applicable"
    | "disabled"
    | "above-threshold"
    | "shrunk"
    | "failed"
    | null
  shrinkReason: string | null
  lastOperationDetails: DeletionOperationDetails | null
  history: DeletionHistoryRow[]
  result: DeletionResult | null
}
