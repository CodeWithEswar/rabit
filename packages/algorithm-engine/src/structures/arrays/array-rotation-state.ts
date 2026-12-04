import type { ArrayItemState } from "../../core/contracts"
import type { ArraySlot } from "./array-storage"

export type RotationDirection = "left" | "right"

export type RotationStrategy =
  | "repeated-shift"
  | "auxiliary-buffer"
  | "reversal"
  | "juggling"

export type RotationPhase =
  | "INITIALIZATION"
  | "DISTANCE_NORMALIZATION"
  | "NO_OP"
  | "SHIFT_STARTED"
  | "TEMPORARY_CAPTURE"
  | "ELEMENT_READ"
  | "ELEMENT_WRITE"
  | "WRAPAROUND_WRITE"
  | "SHIFT_COMPLETED"
  | "OUTPUT_ALLOCATION"
  | "INDEX_MAPPING"
  | "REVERSAL_PHASE_STARTED"
  | "REVERSAL_SWAP"
  | "REVERSAL_PHASE_COMPLETED"
  | "GCD_INITIALIZATION"
  | "GCD_REMAINDER"
  | "GCD_COMPLETED"
  | "CYCLE_STARTED"
  | "CYCLE_NEXT_INDEX"
  | "CYCLE_CLOSURE_CHECK"
  | "CYCLE_MOVEMENT"
  | "CYCLE_CLOSED"
  | "COMPLETED"

export interface RotationGcdStep {
  step: number
  dividend: number
  divisor: number
  quotient: number
  remainder: number
}

export interface RotationGcdState {
  initialA: number
  initialB: number
  currentA: number
  currentB: number
  quotient: number | null
  remainder: number | null
  steps: RotationGcdStep[]
  completed: boolean
  result: number | null
}

export interface RotationPhaseRecord {
  phaseId: string
  phaseNumber: number
  title: string
  start: number
  end: number
  startEventIndex: number
  endEventIndex: number | null
  swaps: number
  reads: number
  writes: number
  completed: boolean
}

export interface RotationCycleInfo {
  cycleIndex: number
  startIndex: number
  length: number
  sequence: number[]
  completed: boolean
}

export interface RotationOperationDetails {
  phase: RotationPhase
  label: string
  formula?: string
  detail: string
  sourceIndex?: number | null
  destinationIndex?: number | null
  wraparound?: boolean
}

export interface RotationHistoryRow {
  stepIndex: number
  phase: RotationPhase
  cycle: string
  source: string
  destination: string
  operation: string
  explanation: string
}

export interface RotationResultMetrics {
  reads: number
  writes: number
  swaps: number
  tempAssignments: number
  completedShifts: number
  internalMovements: number
  wraparoundWrites: number
  outputCopies: number
  outputAllocations: number
  outputCapacity: number
  indexMappings: number
  moduloEvaluations: number
  reversalPhases: number
  pointerUpdates: number
  reversalConditionEvaluations: number
  gcdRemainderOperations: number
  completedCycles: number
  cycleNextCalculations: number
  cycleClosureChecks: number
  finalizedElements: number
}

export interface RotationResult {
  status: "rotated" | "no-op"
  noOpReason?: "empty" | "singleton" | "zero-distance"
  originalArray: number[]
  rotatedArray: number[]
  direction: RotationDirection
  requestedDistance: number
  normalizedDistance: number
  effectiveLeftDistance: number
  strategy: RotationStrategy
  logicalLength: number
  originalCapacity: number
  finalCapacity: number
  mutatesInput: boolean
  gcd: number | null
  cyclesCount: number | null
  cycleLength: number | null
  reversalPhases: number
  metrics: RotationResultMetrics
}

export interface ArrayRotationVisualizationState {
  storage: ArraySlot[]
  output: ArraySlot[] | null
  originalStorage: ArraySlot[]
  originalValues: number[]
  logicalLength: number
  capacity: number
  requestedDistance: number
  normalizedDistance: number
  effectiveLeftDistance: number
  direction: RotationDirection
  strategy: RotationStrategy
  phase: RotationPhase
  temporary: ArrayItemState | null
  sourceIndex: number | null
  destinationIndex: number | null
  left: number | null
  right: number | null
  activePair: [number, number] | null
  duplicateSlotIndices: number[]
  activeSegment: [number, number] | null
  reversalPhases: RotationPhaseRecord[]
  activeReversalPhaseIndex: number | null
  activeCycle: number | null
  cycleStart: number | null
  completedCycles: number[]
  cycleSequence: RotationCycleInfo[]
  visitedCycleIndices: number[]
  gcdState: RotationGcdState | null
  gcdResult: number | null
  completedShifts: number
  currentShiftNumber: number | null
  finalizedIndices: number[]
  lastOperationDetails: RotationOperationDetails | null
  history: RotationHistoryRow[]
  result: RotationResult | null
}
