import type { AlgorithmDefinition } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import { createInitialPrefixSumState } from "../../../structures/arrays/prefix-sum-reducer"
import { PREFIX_SUM_COMPLEXITY } from "./complexity"
import { executePrefixSum } from "./execute"
import { PREFIX_SUM_LEARNING_METADATA } from "./learning"
import {
  PREFIX_SUM_CLASSIC_CAPACITY,
  PREFIX_SUM_CLASSIC_MATRIX,
  PREFIX_SUM_CLASSIC_QUERY,
  PREFIX_SUM_CLASSIC_RECTANGLE,
  PREFIX_SUM_CLASSIC_VALUES,
} from "./presets"
import {
  normalizePrefixMode,
  normalizePrefixRepresentation,
  PREFIX_SUM_INPUT_LIMITS,
  PREFIX_SUM_MODE_OPTIONS,
  PREFIX_SUM_REPRESENTATION_OPTIONS,
  prefixSumInputSchema,
  type PrefixSumInput,
} from "./schema"
import { PREFIX_SUM_SOURCE_CODE } from "./source-code"

export const prefixSumAlgorithm: AlgorithmDefinition<
  PrefixSumInput,
  ReturnType<typeof createInitialArrayState>,
  ExecutionEvent
> = {
  id: "prefix-sum",
  version: 1,
  name: "Prefix Sum",
  category: "arrays",
  description:
    "Cumulative prefix array preprocessing (inclusive & exclusive), O(1) static range sums and averages, target occurrence prefixes, O(n) hash-map subarray counting, and 2D rectangle inclusion-exclusion.",
  difficulty: "intermediate",
  inputSchema: prefixSumInputSchema,
  defaultInput: {
    mode: "range-query",
    representation: "exclusive",
    values: [...PREFIX_SUM_CLASSIC_VALUES],
    capacity: PREFIX_SUM_CLASSIC_CAPACITY,
    query: PREFIX_SUM_CLASSIC_QUERY,
    matrix: PREFIX_SUM_CLASSIC_MATRIX.map((r) => [...r]),
    rectangle: PREFIX_SUM_CLASSIC_RECTANGLE,
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array values",
      minLength: PREFIX_SUM_INPUT_LIMITS.minArrayLength,
      maxLength: PREFIX_SUM_INPUT_LIMITS.maxArrayLength,
      minValue: PREFIX_SUM_INPUT_LIMITS.minValue,
      maxValue: PREFIX_SUM_INPUT_LIMITS.maxValue,
    },
    {
      kind: "enum",
      key: "mode",
      label: "Mode",
      options: PREFIX_SUM_MODE_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "enum",
      key: "representation",
      label: "Representation",
      options: PREFIX_SUM_REPRESENTATION_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    },
    {
      kind: "integer",
      key: "capacity",
      label: "Capacity",
      min: 0,
      max: PREFIX_SUM_INPUT_LIMITS.maxCapacity,
    },
  ],
  supportedPresets: [
    "prefix-basic",
    "prefix-signed",
    "prefix-all-negative",
    "prefix-all-zero",
    "prefix-duplicates",
    "prefix-repeated",
    "prefix-subarray-target",
    "prefix-matrix-classic",
    "prefix-matrix-row",
    "prefix-matrix-col",
    "prefix-matrix-signed",
    "single-element",
    "empty-array",
    "random",
  ],
  defaultVariant: "range-query",
  variants: PREFIX_SUM_MODE_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    description: opt.description,
  })),
  limits: {
    minArrayLength: PREFIX_SUM_INPUT_LIMITS.minArrayLength,
    maxArrayLength: PREFIX_SUM_INPUT_LIMITS.maxArrayLength,
    maxGraphNodes: 0,
    maxGraphEdges: 0,
    maxMatrixRows: PREFIX_SUM_INPUT_LIMITS.maxMatrixRows,
    maxMatrixCols: PREFIX_SUM_INPUT_LIMITS.maxMatrixCols,
    maxTraceEvents: 25000,
    maxTraceMemoryBytes: 8 * 1024 * 1024,
    generationTimeoutMs: 5000,
  },
  rendererId: "array-memory",
  supportedRenderers: ["array-memory", "array-cells", "matrix-grid"],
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
    "prefixReads",
    "additions",
    "subtractions",
    "divisions",
    "prefixWrites",
    "sentinelWrites",
    "initializationWrites",
    "allocationCount",
    "allocatedSlotCount",
    "rangeQueriesCompleted",
    "comparisons",
    "frequencyMatchLookups",
    "frequencyUpdateLookups",
    "frequencyWrites",
    "frequencyIncrements",
    "distinctPrefixKeys",
    "matchesCounted",
    "directInputReads",
    "directAdditions",
  ],
  complexity: PREFIX_SUM_COMPLEXITY,
  learning: PREFIX_SUM_LEARNING_METADATA,
  sourceCode: Object.values(PREFIX_SUM_SOURCE_CODE),
  createInitialState: (rawInput) => {
    const parsed = prefixSumInputSchema.safeParse(rawInput)
    const values = parsed.success
      ? parsed.data.values
      : [...PREFIX_SUM_CLASSIC_VALUES]
    const mode = parsed.success
      ? normalizePrefixMode(parsed.data.mode)
      : "range-query"
    const representation = parsed.success
      ? normalizePrefixRepresentation(parsed.data.representation)
      : "exclusive"
    const capacity = parsed.success
      ? Math.max(values.length, parsed.data.capacity ?? values.length)
      : Math.max(values.length, PREFIX_SUM_CLASSIC_CAPACITY)

    const base = createInitialArrayState(values)
    base.prefixSumState = createInitialPrefixSumState({
      mode,
      representation,
      subarrayStrategy: parsed.success ? parsed.data.subarrayStrategy : undefined,
      values,
      capacity,
      targetK: parsed.success ? parsed.data.targetK : undefined,
      frequencyTarget: parsed.success ? parsed.data.frequencyTarget : undefined,
      query: parsed.success ? parsed.data.query : PREFIX_SUM_CLASSIC_QUERY,
      queries: parsed.success ? parsed.data.queries : undefined,
      matrix: parsed.success ? parsed.data.matrix : PREFIX_SUM_CLASSIC_MATRIX,
      rectangle: parsed.success
        ? parsed.data.rectangle
        : PREFIX_SUM_CLASSIC_RECTANGLE,
    })
    return base
  },
  execute: (input, context, variant) =>
    executePrefixSum(input, context, variant),
  reduce: applyUniversalEvent,
}
