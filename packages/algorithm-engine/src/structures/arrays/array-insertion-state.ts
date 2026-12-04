import type { ArrayItemState } from "../../core/contracts"
import type { ArraySlot, ArrayStorageMode, RelocationState } from "./array-storage"

export type { RelocationState }

export type InsertionPhase =
  | "INITIALIZATION"
  | "CAPACITY_CHECK"
  | "ALLOCATING"
  | "RELOCATING"
  | "STORAGE_COMMIT"
  | "SHIFTING"
  | "INSERTING"
  | "LENGTH_UPDATE"
  | "COMPLETED"
  | "CAPACITY_EXCEEDED"

export type InsertionPositionPreset = "beginning" | "middle" | "end" | "custom"

export interface InsertionOperationDetails {
  phase: InsertionPhase
  label: string
  formula?: string
  detail: string
  sourceIndex?: number | null
  destinationIndex?: number | null
  value?: number | null
}

export interface InsertionHistoryRow {
  stepIndex: number
  phase: InsertionPhase
  source: string
  destination: string
  value: string
  operation: string
  explanation: string
}

export type InsertionResult =
  | {
      status: "inserted"
      updatedArray: number[]
      logicalLength: number
      capacity: number
      insertedIndex: number
      insertedValue: number
      originalLength: number
      originalCapacity: number
      totalShifts: number
      totalReads: number
      totalWrites: number
      relocationCopies: number
      allocationCount: number
    }
  | {
      status: "capacity-exceeded"
      reason: string
      updatedArray: number[]
      logicalLength: number
      capacity: number
      attemptedIndex: number
      attemptedValue: number
      originalLength: number
      originalCapacity: number
      storageMode: ArrayStorageMode
    }

export interface ArrayInsertionVisualizationState {
  storage: ArraySlot[]
  originalValues: number[]
  originalLength: number
  logicalLength: number
  pendingLogicalLength: number
  capacity: number
  originalCapacity: number
  insertionIndex: number
  insertionValue: number
  incomingElement: ArrayItemState
  incomingPlaced: boolean
  storageMode: ArrayStorageMode
  sourceIndex: number | null
  destinationIndex: number | null
  lastShiftedSourceIndex: number | null
  lastShiftedDestIndex: number | null
  shiftedIndices: number[]
  duplicateSlotIndices: number[]
  phase: InsertionPhase
  relocation: RelocationState | null
  lastOperationDetails: InsertionOperationDetails | null
  history: InsertionHistoryRow[]
  result: InsertionResult | null
}
