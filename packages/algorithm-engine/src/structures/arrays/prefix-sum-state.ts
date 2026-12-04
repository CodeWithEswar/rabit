import type { ArrayItemState } from "../../core/contracts"

export type PrefixSumMode =
  | "construction"
  | "range-query"
  | "multiple-queries"
  | "range-average"
  | "frequency-prefix"
  | "subarray-sum"
  | "matrix-prefix"

export type PrefixRepresentation = "inclusive" | "exclusive"

export type PrefixSubarrayStrategy = "optimized-map" | "quadratic-prefix"

export interface RangeQuerySpec {
  id: string
  left: number
  right: number
}

export interface RectangleQuerySpec {
  id: string
  top: number
  left: number
  bottom: number
  right: number
}

export interface PrefixSnapshot {
  inputVersion: string
  representation: PrefixRepresentation
  logicalLength: number
  prefix: readonly number[]
}

export interface MatrixPrefixSnapshot {
  inputVersion: string
  rows: number
  cols: number
  prefix: readonly (readonly number[])[]
}

export interface CompletedQueryResult {
  id: string
  left: number
  right: number
  sum: number
  length: number
  average: number
  prefixReads: number
  subtractions: number
  additions: number
  divisions: number
  inputReads: number
  leftOperandIndex: number | null
  leftOperandValue: number
  rightOperandIndex: number
  rightOperandValue: number
  formulaText: string
  directVerification: number
}

export interface SubarrayTraceRow {
  index: number
  value: number
  prefix: number
  required: number
  matchesAdded: number
  totalMatches: number
}

export interface RectangleOperandDetail {
  label: string
  row: number
  col: number
  sign: "+" | "-"
  value: number
}

export interface CompletedRectangleResult {
  id: string
  top: number
  left: number
  bottom: number
  right: number
  sum: number
  cells: number
  prefixReads: number
  subtractions: number
  additions: number
  inputReads: number
  operands: readonly RectangleOperandDetail[]
  formulaText: string
  directVerification: number
}

export interface PrefixConstructionMetrics {
  inputReads: number
  prefixReads: number
  additions: number
  subtractions: number
  prefixWrites: number
  sentinelWrites: number
  initializationWrites: number
  allocatedSlots: number
}

export interface PrefixQueryMetrics {
  prefixReads: number
  inputReads: number
  additions: number
  subtractions: number
  divisions: number
  completedQueries: number
}

export interface PrefixSubarrayMetrics {
  inputReads: number
  runningAdditions: number
  requiredSubtractions: number
  matchLookups: number
  updateLookups: number
  frequencyWrites: number
  frequencyIncrements: number
  resultAdditions: number
  distinctPrefixKeys: number
  matchesCounted: number
  quadraticCandidates: number
}

export type PrefixPhase =
  | "initial"
  | "building_prefix"
  | "prefix_built"
  | "querying_range"
  | "query_completed"
  | "building_frequency"
  | "counting_subarrays"
  | "building_matrix"
  | "querying_rectangle"
  | "completed"
  | "invalidated"

export interface PrefixOperationDetails {
  label: string
  formula?: string
  detail: string
}

export interface PrefixHistoryRow {
  stepIndex: number
  phase: PrefixPhase
  inputIndex: number | null
  prefixIndex: number | null
  operation: string
  explanation: string
}

export interface PrefixResultSummary {
  mode: PrefixSumMode
  representation: PrefixRepresentation
  inputVersion: string
  builtPrefix: readonly number[]
  queryResults: readonly CompletedQueryResult[]
  totalSubarrayMatches: number | null
  matrixPrefix: readonly (readonly number[])[] | null
  rectangleResult: CompletedRectangleResult | null
  reusedSnapshot: boolean
}

export interface PrefixSumVisualizationState {
  mode: PrefixSumMode
  representation: PrefixRepresentation
  subarrayStrategy: PrefixSubarrayStrategy
  inputVersion: string
  reusedSnapshot: boolean
  input: readonly number[]
  items: readonly ArrayItemState[]
  logicalLength: number
  capacity: number
  prefix: (number | null)[]
  builtSnapshot: PrefixSnapshot | null
  indicator: (0 | 1 | null)[]
  frequencyTarget: number | null
  targetK: number | null
  runningSum: number | null
  requiredPrefix: number | null
  frequencyEntries: readonly [number, number][]
  matchesAdded: number
  totalMatches: number
  subarrayRows: SubarrayTraceRow[]
  matchingRanges: readonly [number, number][]
  quadraticRange: readonly [number, number] | null
  phase: PrefixPhase
  activeInputIndex: number | null
  activePrefixIndex: number | null
  leftOperand: { index: number; value: number } | null
  rightOperand: { index: number; value: number } | null
  activeQuery: RangeQuerySpec | null
  activeQueryResult: CompletedQueryResult | null
  queryHistory: CompletedQueryResult[]
  matrixInput: number[][]
  matrixRows: number
  matrixCols: number
  matrixPrefix: (number | null)[][]
  matrixSnapshot: MatrixPrefixSnapshot | null
  activeMatrixCell: readonly [number, number] | null
  matrixOperandCells: readonly {
    row: number
    col: number
    role: "above" | "left" | "overlap" | "full"
    sign: "+" | "-"
    value: number
  }[]
  activeRectangle: RectangleQuerySpec | null
  rectangleResult: CompletedRectangleResult | null
  constructionMetrics: PrefixConstructionMetrics
  queryMetrics: PrefixQueryMetrics
  subarrayMetrics: PrefixSubarrayMetrics
  lastOperationDetails: PrefixOperationDetails | null
  history: PrefixHistoryRow[]
  result: PrefixResultSummary | null
}
