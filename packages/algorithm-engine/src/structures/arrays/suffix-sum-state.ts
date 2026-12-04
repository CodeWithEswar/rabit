import type { ArrayItemState } from "../../core/contracts"
import type { CompletedQueryResult, RangeQuerySpec } from "./prefix-sum-state"

export type SuffixSumMode =
  | "construction"
  | "range-query"
  | "multiple-queries"
  | "suffix-average"
  | "frequency-suffix"
  | "prefix-suffix"
  | "equilibrium-index"
  | "equal-partition"
  | "minimum-partition-difference"
  | "product-except-self"

export type SuffixRepresentation = "inclusive" | "exclusive" | "padded-inclusive"

export type EquilibriumStrategy = "optimized" | "precomputed"
export type EquilibriumTarget = "all" | "first"
export type ProductStrategy = "optimized" | "two-buffer"

export interface SuffixConstructionMetrics {
  inputReads: number
  suffixReads: number
  additions: number
  subtractions: number
  suffixWrites: number
  sentinelWrites: number
  initializationWrites: number
  allocatedSlots: number
  equalityComparisons: number
}

export interface SuffixQueryMetrics {
  suffixReads: number
  inputReads: number
  additions: number
  subtractions: number
  divisions: number
  completedQueries: number
}

export interface SuffixEquilibriumMetrics {
  totalPassInputReads: number
  totalPassAdditions: number
  scanInputReads: number
  rightSumSubtractions: number
  equalityComparisons: number
  leftSumAdditions: number
  equilibriumIndicesFound: number
}

export interface SuffixPartitionMetrics {
  totalPassInputReads: number
  totalPassAdditions: number
  scanInputReads: number
  leftSumAdditions: number
  rightSumSubtractions: number
  equalityComparisons: number
  partitionsEvaluated: number
  bestUpdates: number
}

export interface SuffixProductMetrics {
  inputReads: number
  outputReads: number
  outputWrites: number
  prefixBufferWrites: number
  suffixBufferWrites: number
  bufferReads: number
  prefixMultiplications: number
  suffixMultiplications: number
  combinationMultiplications: number
  totalMultiplications: number
}

export interface SuffixSnapshot {
  inputVersion: string
  representation: SuffixRepresentation
  logicalLength: number
  direction: "reverse"
  suffix: readonly number[]
  prefix?: readonly number[]
  algorithmVersion: string
  constructionMetrics: SuffixConstructionMetrics
}

export interface PartitionProfilePoint {
  boundary: number
  leftSum: number
  rightSum: number
  difference: number
}

export type SuffixPhase =
  | "initial"
  | "building_suffix"
  | "suffix_built"
  | "querying_range"
  | "query_completed"
  | "building_frequency"
  | "comparing_prefix_suffix"
  | "scanning_equilibrium"
  | "scanning_partition"
  | "product_prefix_pass"
  | "product_suffix_pass"
  | "product_combine_pass"
  | "completed"
  | "invalidated"

export interface SuffixOperationDetails {
  label: string
  formula?: string
  detail: string
}

export interface SuffixHistoryRow {
  stepIndex: number
  phase: SuffixPhase
  inputIndex: number | null
  suffixIndex: number | null
  operation: string
  explanation: string
}

export interface SuffixResultSummary {
  mode: SuffixSumMode
  representation: SuffixRepresentation
  inputVersion: string
  builtSuffix: readonly number[]
  builtPrefix: readonly number[] | null
  queryResults: readonly CompletedQueryResult[]
  equilibriumIndices: readonly number[] | null
  firstEquilibriumIndex: number | null
  equalPartitionBoundaries: readonly number[] | null
  minimumPartitionDifference: number | null
  bestPartitionBoundaries: readonly number[] | null
  productOutput: readonly string[] | null
  reusedSnapshot: boolean
}

export interface SuffixSumVisualizationState {
  mode: SuffixSumMode
  phase: SuffixPhase
  representation: SuffixRepresentation
  equilibriumStrategy: EquilibriumStrategy
  equilibriumTarget: EquilibriumTarget
  productStrategy: ProductStrategy
  inputVersion: string
  reusedSnapshot: boolean
  direction: "forward" | "reverse"
  input: readonly number[]
  items: readonly ArrayItemState[]
  logicalLength: number
  capacity: number
  suffix: (number | null)[]
  prefixCompare: (number | null)[]
  builtSnapshot: SuffixSnapshot | null
  indicator: (0 | 1 | null)[]
  frequencyTarget: number | null
  activeInputIndex: number | null
  activeSuffixIndex: number | null
  inputOperand: { index: number; value: number } | null
  rightOperand: { index: number; value: number } | null
  activeQuery: RangeQuerySpec | null
  activeQueryResult: CompletedQueryResult | null
  queryHistory: CompletedQueryResult[]
  splitBoundary: number | null
  boundaryPrefixSum: number | null
  boundarySuffixSum: number | null
  boundaryTotalSum: number | null
  equilibriumTotalSum: number | null
  equilibriumLeftSum: number | null
  equilibriumRightSum: number | null
  equilibriumPivotIndex: number | null
  equilibriumIndices: number[]
  equilibriumMatched: boolean | null
  partitionTotalSum: number | null
  partitionBoundary: number | null
  partitionLeftSum: number | null
  partitionRightSum: number | null
  partitionDifference: number | null
  bestPartitionDifference: number | null
  bestPartitionBoundaries: number[]
  equalPartitionBoundaries: number[]
  partitionProfile: PartitionProfilePoint[]
  productPass: "idle" | "prefix" | "suffix" | "combine" | "completed"
  productPrefixAcc: string | null
  productSuffixAcc: string | null
  productLeftBuffer: (string | null)[]
  productRightBuffer: (string | null)[]
  productOutput: (string | null)[]
  constructionMetrics: SuffixConstructionMetrics
  queryMetrics: SuffixQueryMetrics
  equilibriumMetrics: SuffixEquilibriumMetrics
  partitionMetrics: SuffixPartitionMetrics
  productMetrics: SuffixProductMetrics
  lastOperationDetails: SuffixOperationDetails | null
  history: SuffixHistoryRow[]
  result: SuffixResultSummary | null
}
