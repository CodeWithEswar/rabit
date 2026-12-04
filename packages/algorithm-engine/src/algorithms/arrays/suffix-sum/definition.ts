import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialSuffixSumState } from "../../../structures/arrays/suffix-sum-reducer"
import { SUFFIX_SUM_COMPLEXITY } from "./complexity"
import { executeSuffixSum } from "./execute"
import { SUFFIX_SUM_LEARNING_METADATA } from "./learning"
import {
  SUFFIX_SUM_CLASSIC_CAPACITY,
  SUFFIX_SUM_CLASSIC_QUERY,
  SUFFIX_SUM_CLASSIC_VALUES,
} from "./presets"
import {
  normalizeEquilibriumStrategy,
  normalizeEquilibriumTarget,
  normalizeProductStrategy,
  normalizeSuffixMode,
  normalizeSuffixRepresentation,
  SUFFIX_REPRESENTATION_OPTIONS,
  SUFFIX_SUM_INPUT_LIMITS,
  SUFFIX_SUM_MODE_OPTIONS,
  suffixSumInputSchema,
  type SuffixSumInput,
} from "./schema"
import { SUFFIX_SUM_SOURCE_CODE } from "./source-code"

export const suffixSumAlgorithm: AlgorithmDefinition<
  SuffixSumInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "suffix-sum",
  version: 1,
  name: "Suffix Sum",
  category: "arrays",
  description:
    "Reverse cumulative suffix accumulation supporting padded-inclusive, inclusive, and exclusive forms, O(1) range queries, bidirectional prefix-suffix identity, O(1)-space equilibrium & partitioning, and bounded BigInt Product Except Self.",
  difficulty: "intermediate",
  inputSchema: suffixSumInputSchema,
  defaultInput: {
    mode: "construction",
    representation: "padded-inclusive",
    values: [...SUFFIX_SUM_CLASSIC_VALUES],
    capacity: SUFFIX_SUM_CLASSIC_CAPACITY,
    query: SUFFIX_SUM_CLASSIC_QUERY,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array values",
      minLength: SUFFIX_SUM_INPUT_LIMITS.minLength,
      maxLength: SUFFIX_SUM_INPUT_LIMITS.maxLength,
      minValue: SUFFIX_SUM_INPUT_LIMITS.minValue,
      maxValue: SUFFIX_SUM_INPUT_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "mode",
      label: "Mode",
      options: SUFFIX_SUM_MODE_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "enum",
      key: "representation",
      label: "Representation",
      options: SUFFIX_REPRESENTATION_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "integer",
      key: "capacity",
      label: "Capacity",
      min: 0,
      max: SUFFIX_SUM_INPUT_LIMITS.maxCapacity,
    },
  ],
  supportedPresets: [
    "suffix-basic",
    "suffix-classic",
    "suffix-signed",
    "suffix-all-negative",
    "suffix-all-zero",
    "suffix-duplicates",
    "suffix-equilibrium",
    "suffix-multiple-equilibrium",
    "suffix-equal-partition",
    "suffix-min-difference",
    "suffix-product",
    "suffix-product-zero",
    "suffix-product-two-zeroes",
    "suffix-singleton",
    "suffix-empty",
    "random",
  ],
  defaultVariant: "construction",
  variants: SUFFIX_SUM_MODE_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    description: opt.description,
  })),
  limits: {
    minArrayLength: SUFFIX_SUM_INPUT_LIMITS.minLength,
    maxArrayLength: SUFFIX_SUM_INPUT_LIMITS.maxLength,
    maxGraphNodes: 0,
    maxGraphEdges: 0,
    maxMatrixRows: 0,
    maxMatrixCols: 0,
    maxTraceEvents: 25000,
    maxTraceMemoryBytes: 8 * 1024 * 1024,
    generationTimeoutMs: 5000,
  },
  rendererId: "suffix-sum",
  supportedRenderers: ["suffix-sum", "array-memory", "array-cells"],
  capabilities: {
    supportsCustomInput: true,
    supportsRandomInput: true,
    supportsReversePlayback: true,
    supportsComparison: true,
    supportsCodeSynchronization: true,
    supportsMemoryInspection: true,
    supportsCallStack: false,
    supportsGraphInteraction: false,
    supportsExport: true,
  },
  metricKeys: [
    "reads",
    "writes",
    "inputReads",
    "suffixReads",
    "additions",
    "subtractions",
    "divisions",
    "suffixWrites",
    "sentinelWrites",
    "initializationWrites",
    "allocationCount",
    "allocatedSlotCount",
    "rangeQueriesCompleted",
    "comparisons",
    "equalityComparisons",
    "multiplications",
    "prefixMultiplications",
    "suffixMultiplications",
    "combinationMultiplications",
    "outputReads",
    "outputWrites",
    "prefixBufferWrites",
    "suffixBufferWrites",
    "bufferReads",
    "equilibriumIndicesFound",
    "partitionsEvaluated",
    "directInputReads",
    "directAdditions",
  ],
  complexity: SUFFIX_SUM_COMPLEXITY,
  learning: SUFFIX_SUM_LEARNING_METADATA,
  sourceCode: Object.values(SUFFIX_SUM_SOURCE_CODE),
  createInitialState: (rawInput) => {
    const parsed = suffixSumInputSchema.safeParse(rawInput)
    const values = parsed.success
      ? parsed.data.values
      : [...SUFFIX_SUM_CLASSIC_VALUES]
    const mode = parsed.success
      ? normalizeSuffixMode(parsed.data.mode)
      : "construction"
    const representation = parsed.success
      ? normalizeSuffixRepresentation(parsed.data.representation)
      : "padded-inclusive"
    const capacity = parsed.success
      ? Math.max(values.length, parsed.data.capacity ?? values.length)
      : Math.max(values.length, SUFFIX_SUM_CLASSIC_CAPACITY)

    const base = createInitialArrayState(values)
    base.suffixSumState = createInitialSuffixSumState({
      mode,
      representation,
      equilibriumStrategy: parsed.success
        ? normalizeEquilibriumStrategy(parsed.data.equilibriumStrategy)
        : "optimized",
      equilibriumTarget: parsed.success
        ? normalizeEquilibriumTarget(parsed.data.equilibriumTarget)
        : "all",
      productStrategy: parsed.success
        ? normalizeProductStrategy(parsed.data.productStrategy)
        : "optimized",
      values,
      capacity,
      frequencyTarget: parsed.success ? parsed.data.frequencyTarget : 2,
    })
    return base
  },
  execute: (input, context, variant) =>
    executeSuffixSum(input, context, variant),
  reduce: applyUniversalEvent,
}
