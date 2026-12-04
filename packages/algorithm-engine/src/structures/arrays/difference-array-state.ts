import type { ArrayItemState } from "../../core/contracts"

export type DifferenceArrayMode =
  | "construction"
  | "reconstruction"
  | "single-update"
  | "multiple-updates"
  | "direct-comparison"
  | "boundary-cancellation"
  | "range-coverage"
  | "maximum-overlap"
  | "matrix-construction"
  | "matrix-update"
  | "matrix-reconstruction"

export type DifferenceRepresentation = "standard" | "padded"

export type EndpointConvention = "inclusive" | "half-open"

export interface RangeUpdateSpec {
  id: string
  left: number
  right: number
  delta: number
  label?: string
  enabled?: boolean
}

export interface RangeUpdateHistoryEntry {
  updateId: string
  left: number
  right: number
  inclusiveRight: number | null
  endpointConvention: EndpointConvention
  delta: number
  kind: "apply" | "undo" | "redo" | "noop"
  status: "applied" | "rejected" | "noop"
  startIndex: number | null
  cancelIndex: number | null
  startBefore: number | null
  startAfter: number | null
  cancelBefore: number | null
  cancelAfter: number | null
  boundaryReads: number
  boundaryWrites: number
  additions: number
  subtractions: number
  affectedCount: number
  reason?: string
}

export interface RectangleUpdateSpec {
  id: string
  r1: number
  c1: number
  r2: number
  c2: number
  delta: number
  enabled?: boolean
}

export interface MatrixCornerDetail {
  label: string
  role: "top-left" | "top-right" | "bottom-left" | "bottom-right"
  row: number
  col: number
  sign: "+" | "-"
  effectiveDelta: number
  before: number
  after: number
  isSentinelRow: boolean
  isSentinelCol: boolean
}

export interface RectangleUpdateHistoryEntry {
  updateId: string
  r1: number
  c1: number
  r2: number
  c2: number
  delta: number
  status: "applied" | "rejected"
  affectedCells: number
  corners: readonly MatrixCornerDetail[]
  reason?: string
}

export interface DifferenceSnapshot {
  inputVersion: string
  logicalLength: number
  representation: DifferenceRepresentation
  difference: readonly number[]
  appliedUpdateVersion: string
  reconstructionVersion: string
  algorithmVersion: number
}

export interface MatrixDifferenceSnapshot {
  inputVersion: string
  rows: number
  cols: number
  differenceMatrix: readonly (readonly number[])[]
  appliedUpdateVersion: string
  reconstructionVersion: string
  algorithmVersion: number
}

export interface DifferenceMetrics {
  inputReads: number
  differenceReads: number
  additions: number
  subtractions: number
  negations: number
  differenceWrites: number
  boundaryReads: number
  boundaryWrites: number
  outputReads: number
  outputWrites: number
  allocatedSlots: number
  initializationWrites: number
  sentinelVerifications: number
  conceptualZeroOperands: number
  affectedElements: number
}

export interface DifferenceComparisonMetrics {
  directInputReads: number
  directAdditions: number
  directElementWrites: number
  directTotalAffected: number
  differenceConstructionReads: number
  differenceConstructionWrites: number
  differenceBoundaryReads: number
  differenceBoundaryWrites: number
  differenceReconstructionReads: number
  differenceReconstructionAdditions: number
  differenceReconstructionWrites: number
  differenceTotalWrites: number
  outputsMatch: boolean
}

export interface CoverageResult {
  domainLength: number
  coverage: readonly number[]
  maximumOverlap: number | null
  firstMaximizingIndex: number | null
  maximizingIndices: readonly number[]
  contiguousRegions: readonly { start: number; end: number; overlap: number }[]
}

export interface MatrixOperandBreakdown {
  row: number
  col: number
  currentDiff: number
  topValue: number | null
  leftValue: number | null
  diagonalValue: number | null
  resultValue: number
  formula: string
}

export interface MatrixDifferenceConstructionOperand {
  row: number
  col: number
  currentInput: number | null
  topInput: number | null
  leftInput: number | null
  diagonalInput: number | null
  resultDiff: number
  isSentinelCell: boolean
  conceptualZerosUsed: number
  physicalReadsUsed: number
  formula: string
}

export type DifferencePhase =
  | "initial"
  | "constructing_difference"
  | "difference_constructed"
  | "applying_update"
  | "update_applied"
  | "update_rejected"
  | "reconstructing_output"
  | "output_materialized"
  | "comparing_direct"
  | "computing_coverage"
  | "constructing_matrix"
  | "applying_rectangle"
  | "reconstructing_matrix"
  | "completed"

export interface DifferenceOperationDetails {
  label: string
  formula?: string
  detail: string
}

export interface DifferenceHistoryRow {
  stepIndex: number
  phase: DifferencePhase
  activeIndex: number | null
  operation: string
  explanation: string
}

export interface DifferenceArrayVisualizationState {
  mode: DifferenceArrayMode
  phase: DifferencePhase
  representation: DifferenceRepresentation
  endpointConvention: EndpointConvention
  inputVersion: string
  reusedSnapshot: boolean
  original: readonly number[]
  items: readonly ArrayItemState[]
  logicalLength: number
  capacity: number
  difference: (number | null)[]
  initialDifference: readonly number[] | null
  output: (number | null)[]
  directOutput: (number | null)[]
  outputIsCurrent: boolean
  closedSignalSum: number | null
  closedSignalValid: boolean | null
  sentinelVerified: boolean
  activeIndex: number | null
  activeReadIndices: readonly number[]
  activeStartBoundary: number | null
  activeCancelBoundary: number | null
  activeRange: readonly [number, number] | null
  activeDelta: number | null
  activeUpdateId: string | null
  runningSum: number
  pendingUpdates: readonly RangeUpdateSpec[]
  updateHistory: DifferenceUpdateViewHistory
  coverageResult: CoverageResult | null
  comparison: DifferenceComparisonMetrics | null
  matrixInput: readonly (readonly number[])[]
  matrixRows: number
  matrixCols: number
  matrixDifference: (number | null)[][]
  matrixOutput: (number | null)[][]
  directMatrixOutput: (number | null)[][]
  matrixOutputIsCurrent: boolean
  matrixRowZeroSumsValid: boolean | null
  matrixColZeroSumsValid: boolean | null
  activeMatrixCoord: readonly [number, number] | null
  activeRectangle: RectangleUpdateSpec | null
  activeCornerMarkers: readonly MatrixCornerDetail[]
  activeMatrixOperand: MatrixOperandBreakdown | null
  activeMatrixConstructOperand: MatrixDifferenceConstructionOperand | null
  rectangleHistory: RectangleUpdateHistoryEntry[]
  metrics: DifferenceMetrics
  currentOperation: DifferenceOperationDetails | null
  historyRows: DifferenceHistoryRow[]
  errorMessage: string | null
}

export interface DifferenceUpdateViewHistory {
  entries: RangeUpdateHistoryEntry[]
  rejectedCount: number
}
