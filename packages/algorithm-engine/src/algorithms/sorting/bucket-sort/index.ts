import { z } from "zod"
import type {
  AlgorithmDefinition,
  ArrayItemState,
  ExecutionContextInterface,
  UniversalVisualizationState,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  applyUniversalEvent,
  createInitialArrayState,
} from "../../../core/state-reducer"
import {
  BUCKET_MAX_ARRAY_LENGTH,
  BUCKET_MAX_COUNT,
  BUCKET_MAX_VALUE,
  BUCKET_MIN_COUNT,
  BUCKET_MIN_VALUE,
  computeBucketBoundaries,
  computeDistributionAnalysis,
  createInitialBucketSortState,
  getBucketIndex,
  resolveBucketConfig,
  verifyBucketCollectionInvariant,
  verifyBucketDistributionInvariant,
  type BucketState,
} from "../../../structures/bucket/bucket-state"
import { createNumericArraySchema } from "../../../validation/input-validation"
import { executeInsertionSortKernel } from "../insertion-sort/kernel"
import {
  BUCKET_SORT_DEFAULT_INPUT,
  BUCKET_SORT_GUIDED_INPUT,
  BUCKET_SORT_STABILITY_INPUT,
  BUCKET_SORT_WORST_CASE_INPUT,
  BUCKET_VS_COMPARISON_ROWS,
  computeTheoreticalBucketSortMetrics,
} from "./complexity"
import {
  BUCKET_SORT_LEARNING_METADATA,
  BUCKET_SORT_PRACTICE_QUESTIONS,
} from "./learning"
import { getBucketSortSourceCode } from "./source-code"

export {
  BUCKET_SORT_DEFAULT_INPUT,
  BUCKET_SORT_GUIDED_INPUT,
  BUCKET_SORT_LEARNING_METADATA,
  BUCKET_SORT_PRACTICE_QUESTIONS,
  BUCKET_SORT_STABILITY_INPUT,
  BUCKET_SORT_WORST_CASE_INPUT,
  BUCKET_VS_COMPARISON_ROWS,
  computeTheoreticalBucketSortMetrics,
  getBucketSortSourceCode,
}
export type {
  BucketComparisonMatrixRow,
  BucketSortTheoreticalMetrics,
} from "./complexity"
export type { BucketSortPracticeQuestion } from "./learning"

export interface BucketSortInput {
  values: number[]
  bucketCount?: number
}

const baseArraySchema = createNumericArraySchema({
  minLength: 0,
  maxLength: BUCKET_MAX_ARRAY_LENGTH,
  minValue: BUCKET_MIN_VALUE,
  maxValue: BUCKET_MAX_VALUE,
  integerOnly: true,
})

export const bucketSortInputSchema = baseArraySchema
  .extend({
    bucketCount: z
      .number()
      .int("Bucket count must be an integer.")
      .min(BUCKET_MIN_COUNT, `Bucket count must be at least ${BUCKET_MIN_COUNT}.`)
      .max(BUCKET_MAX_COUNT, `Bucket count must be at most ${BUCKET_MAX_COUNT}.`)
      .optional(),
  })
  .superRefine((data, ctx) => {
    for (let i = 0; i < data.values.length; i++) {
      const val = data.values[i]!
      if (
        !Number.isSafeInteger(val) ||
        val < BUCKET_MIN_VALUE ||
        val > BUCKET_MAX_VALUE
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["values"],
          message: `Value ${val} at index ${i} must be an integer within [${BUCKET_MIN_VALUE}, ${BUCKET_MAX_VALUE}].`,
        })
        break
      }
    }
  })

const BUCKET_LOCAL_LOCATION_MAP: Readonly<Record<string, string>> = {
  outer_loop: "local_sort_loop",
  extract_key: "extract_local_key",
  initialize_pointer: "extract_local_key",
  compare_predecessor: "compare_local_elements",
  shift_element: "shift_local_element",
  decrement_pointer: "compare_local_elements",
  insert_key: "insert_local_key",
  complete_pass: "insert_local_key",
}

function buildBucketVariableSnapshot(vars: {
  n: number
  bucketCount: number
  min: number | null
  max: number | null
  rangeSize: number | null
  i: number | null
  activeValue: number | null
  mappedBucket: number | null
  distributedCount: number
  completedBuckets: number
  collectedCount: number
}) {
  return {
    n: { name: "n", value: vars.n, valueType: "number" as const, scope: "bucketSort" },
    bucketCount: {
      name: "bucketCount",
      value: vars.bucketCount,
      valueType: "number" as const,
      scope: "bucketSort",
    },
    min: {
      name: "min",
      value: vars.min,
      valueType: vars.min === null ? ("null" as const) : ("number" as const),
      scope: "range",
    },
    max: {
      name: "max",
      value: vars.max,
      valueType: vars.max === null ? ("null" as const) : ("number" as const),
      scope: "range",
    },
    rangeSize: {
      name: "rangeSize",
      value: vars.rangeSize,
      valueType: vars.rangeSize === null ? ("null" as const) : ("number" as const),
      scope: "range",
    },
    i: {
      name: "i",
      value: vars.i,
      valueType: vars.i === null ? ("null" as const) : ("number" as const),
      scope: "loop",
    },
    activeValue: {
      name: "activeValue",
      value: vars.activeValue,
      valueType: vars.activeValue === null ? ("null" as const) : ("number" as const),
      scope: "distribution",
    },
    mappedBucket: {
      name: "mappedBucket",
      value: vars.mappedBucket,
      valueType: vars.mappedBucket === null ? ("null" as const) : ("number" as const),
      scope: "distribution",
    },
    distributedCount: {
      name: "distributedCount",
      value: vars.distributedCount,
      valueType: "number" as const,
      scope: "distribution",
    },
    completedBuckets: {
      name: "completedBuckets",
      value: vars.completedBuckets,
      valueType: "number" as const,
      scope: "localSort",
    },
    collectedCount: {
      name: "collectedCount",
      value: vars.collectedCount,
      valueType: "number" as const,
      scope: "collection",
    },
  }
}

function* executeBucketSort(
  input: BucketSortInput,
  ctx: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const n = input.values.length
  const parsedSchema = bucketSortInputSchema.safeParse(input)
  if (!parsedSchema.success) {
    yield ctx.record({
      type: "execution.failed",
      locationKey: "validate_input",
      payload: {
        code: "BUCKET_SORT_VALIDATION_ERROR",
        reason:
          parsedSchema.error.issues[0]?.message ??
          "Invalid Bucket Sort input.",
      },
    })
    return
  }

  const { mode, bucketCount } = resolveBucketConfig(
    n,
    variant,
    input.bucketCount,
  )

  yield ctx.record({
    type: "execution.started",
    locationKey: "validate_input",
    payload: {
      inputSummary:
        n === 0
          ? "[] (empty input)"
          : `[${input.values.slice(0, 6).join(", ")}${n > 6 ? ", ..." : ""}] (${n} items, ${bucketCount} ${mode === "auto" ? "auto " : ""}buckets)`,
      elementCount: n,
    },
  })

  if (n === 0) {
    yield ctx.record({
      type: "execution.completed",
      locationKey: "validate_input",
      payload: {
        summary: "Empty input returns [] immediately without allocating buckets.",
        completedIndices: [],
      },
    })
    return
  }

  const items: ArrayItemState[] = input.values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))

  let min = items[0]!.value
  let max = items[0]!.value

  yield ctx.record({
    type: "bucket.range_scan_started",
    locationKey: "scan_minimum",
    payload: {
      elementCount: n,
      initialMin: min,
      initialMax: max,
      scannedCount: 1,
    },
    metricDeltas: { reads: 1 },
  })

  for (let i = 1; i < n; i++) {
    ctx.checkCancelled()
    const val = items[i]!.value
    yield ctx.record({
      type: "element.read",
      locationKey: "scan_minimum",
      payload: { index: i, value: val },
      metricDeltas: { reads: 1, rangeComparisons: 2, iterations: 1 },
    })
    if (val < min) {
      const prev = min
      min = val
      yield ctx.record({
        type: "bucket.minimum_updated",
        locationKey: "scan_minimum",
        payload: { index: i, previousMin: prev, nextMin: min },
      })
    }
    if (val > max) {
      const prev = max
      max = val
      yield ctx.record({
        type: "bucket.maximum_updated",
        locationKey: "scan_maximum",
        payload: { index: i, previousMax: prev, nextMax: max },
      })
    }
  }

  const range = max - min + 1
  yield ctx.record({
    type: "bucket.range_calculated",
    locationKey: "calculate_range",
    payload: { elementCount: n, min, max, range },
  })

  yield ctx.record({
    type: "bucket.partition_created",
    locationKey: "allocate_buckets",
    payload: { min, max, range, bucketCount },
  })

  const boundaries = computeBucketBoundaries(min, range, bucketCount)

  yield ctx.record({
    type: "memory.allocate",
    locationKey: "allocate_buckets",
    payload: {
      blockId: "buckets",
      label: `buckets[0..${bucketCount - 1}]`,
      category: "logical-auxiliary",
      units: bucketCount,
      description: `${bucketCount} ordered bucket descriptors covering [${min}..${max}].`,
    },
  })
  yield ctx.record({
    type: "memory.allocate",
    locationKey: "allocate_buckets",
    payload: {
      blockId: "bucket_items",
      label: `bucketElements (${n} refs)`,
      category: "logical-auxiliary",
      units: n,
      description: `Element identity references stored inside distributed buckets.`,
    },
  })
  yield ctx.record({
    type: "memory.allocate",
    locationKey: "initialize_output",
    payload: {
      blockId: "output",
      label: `output[0..${n - 1}]`,
      category: "logical-auxiliary",
      units: n,
      description: `Collected output array holding ${n} element references.`,
    },
  })

  yield ctx.record({
    type: "bucket.allocated",
    locationKey: "allocate_buckets",
    payload: { bucketCount, boundaries },
    metricDeltas: { bucketAllocations: bucketCount },
  })

  const localBuckets: BucketState[] = boundaries.map((b) => ({
    id: b.id,
    index: b.index,
    lowerBound: b.lowerBound,
    upperBound: b.upperBound,
    emptyDomain: b.emptyDomain,
    elements: [],
    initialDistributionOrder: [],
    status: "empty",
    comparisons: 0,
    shifts: 0,
    insertions: 0,
    writes: 0,
    sortedPrefixLength: 0,
    passHistory: [],
  }))

  let distributedCount = 0
  for (let i = 0; i < n; i++) {
    ctx.checkCancelled()
    const item = items[i]!
    const bucketIdx = getBucketIndex(item.value, min, range, bucketCount)
    const equation = `floor((${item.value} - (${min})) * ${bucketCount} / ${range}) = ${bucketIdx}`

    yield ctx.record({
      type: "bucket.mapping_calculated",
      locationKey: "calculate_bucket_index",
      payload: {
        inputIndex: i,
        value: item.value,
        min,
        range,
        bucketCount,
        bucketIndex: bucketIdx,
        equation,
      },
      metricDeltas: { bucketMappings: 1, reads: 1, iterations: 1 },
    })

    const target = localBuckets[bucketIdx]!
    target.elements.push({ ...item })
    target.initialDistributionOrder.push({ ...item })
    target.status = "ready"
    distributedCount += 1

    yield ctx.record({
      type: "bucket.element_distributed",
      locationKey: "append_to_bucket",
      payload: {
        inputIndex: i,
        bucketIndex: bucketIdx,
        value: item.value,
        itemId: item.id,
        initialIndex: item.initialIndex,
        distributedCount,
      },
      metricDeltas: { distributionWrites: 1, auxiliaryWrites: 1 },
    })
  }

  const distInvariant = verifyBucketDistributionInvariant(
    localBuckets,
    n,
    "distributing",
  )
  if (!distInvariant.valid) {
    yield ctx.record({
      type: "execution.failed",
      payload: { code: "BUCKET_DISTRIBUTION_INVARIANT", reason: distInvariant.note },
    })
    return
  }

  const distAnalysis = computeDistributionAnalysis(localBuckets, n)
  yield ctx.record({
    type: "bucket.distribution_completed",
    locationKey: "distribution_loop",
    isCheckpointHint: true,
    payload: {
      bucketCount,
      occupancies: distAnalysis.occupancies,
      nonemptyBuckets: distAnalysis.nonemptyBuckets,
      emptyBuckets: distAnalysis.emptyBuckets,
      maxOccupancy: distAnalysis.maxOccupancy,
    },
    metricDeltas: {
      nonemptyBuckets: distAnalysis.nonemptyBuckets,
      maxBucketOccupancy: distAnalysis.maxOccupancy,
    },
  })

  yield ctx.record({
    type: "variable.set",
    locationKey: "distribution_loop",
    payload: {
      name: "bucketDistribution",
      value: distAnalysis.occupancies,
      scope: "distribution",
    },
  })

  let completedBuckets = 0
  for (let bIdx = 0; bIdx < bucketCount; bIdx++) {
    ctx.checkCancelled()
    const bucket = localBuckets[bIdx]!
    const bucketItems = bucket.elements.filter(
      (el): el is ArrayItemState => el !== null,
    )

    if (bucketItems.length < 2) {
      completedBuckets += 1
      bucket.status = "sorted"
      yield ctx.record({
        type: "bucket.local_sort_skipped",
        locationKey: "local_sort_skip",
        payload: {
          bucketIndex: bIdx,
          elementCount: bucketItems.length,
          completedBuckets,
          reason: bucketItems.length === 0 ? "empty" : "singleton",
        },
        metricDeltas: { completedBuckets: 1 },
      })
      continue
    }

    const parentExecId = `bucket-sort-${ctx.seed}`
    const childExecId = `${parentExecId}:B${bIdx}:insertion`
    yield ctx.record({
      type: "bucket.local_sort_started",
      locationKey: "local_sort_loop",
      isCheckpointHint: true,
      payload: {
        bucketIndex: bIdx,
        elementCount: bucketItems.length,
        lowerBound: bucket.lowerBound,
        upperBound: bucket.upperBound,
        context: {
          parentExecutionId: parentExecId,
          childExecutionId: childExecId,
          algorithmId: "insertion-sort",
          bucketIndex: bIdx,
          bucketId: bucket.id,
        },
      },
    })

    const localResult = yield* executeInsertionSortKernel({
      items: bucketItems,
      ctx,
      emitLifecycleEvents: false,
      locationMap: BUCKET_LOCAL_LOCATION_MAP,
      metricMode: "nested-bucket",
    })

    bucket.elements = localResult.sortedItems.map((el) => ({ ...el }))
    bucket.status = "sorted"
    completedBuckets += 1

    yield ctx.record({
      type: "bucket.local_sort_completed",
      locationKey: "insert_local_key",
      isCheckpointHint: true,
      payload: {
        bucketIndex: bIdx,
        comparisons: localResult.comparisons,
        shifts: localResult.shifts,
        insertions: localResult.insertions,
        writes: localResult.writes,
        completedBuckets,
        sortedValues: localResult.sortedItems.map((el) => el.value),
      },
      metricDeltas: { completedBuckets: 1 },
    })
  }

  yield ctx.record({
    type: "bucket.collection_started",
    locationKey: "initialize_output",
    payload: { bucketCount, elementCount: n },
  })

  const output: ArrayItemState[] = []
  let outputIndex = 0
  for (let bIdx = 0; bIdx < bucketCount; bIdx++) {
    const bucket = localBuckets[bIdx]!
    for (let localIdx = 0; localIdx < bucket.elements.length; localIdx++) {
      ctx.checkCancelled()
      const el = bucket.elements[localIdx]
      if (!el) continue
      output.push({ ...el })
      const collectedCount = output.length
      const bucketDone = localIdx === bucket.elements.length - 1
      yield ctx.record({
        type: "bucket.element_collected",
        locationKey: "append_to_output",
        payload: {
          bucketIndex: bIdx,
          localIndex: localIdx,
          outputIndex,
          value: el.value,
          itemId: el.id,
          initialIndex: el.initialIndex,
          collectedCount,
          bucketDone,
        },
        metricDeltas: {
          outputWrites: 1,
          writes: 1,
          reads: 1,
          iterations: 1,
        },
      })
      outputIndex += 1
    }
  }

  const colInvariant = verifyBucketCollectionInvariant(items, output)
  if (!colInvariant.valid) {
    yield ctx.record({
      type: "execution.failed",
      payload: {
        code: "BUCKET_COLLECTION_INVARIANT",
        reason: colInvariant.note,
      },
    })
    return
  }

  yield ctx.record({
    type: "bucket.collection_completed",
    locationKey: "return_output",
    payload: {
      collectedCount: output.length,
      outputValues: output.map((el) => el.value),
    },
  })

  yield ctx.record({
    type: "memory.release",
    locationKey: "return_output",
    payload: { blockId: "output" },
  })
  yield ctx.record({
    type: "memory.release",
    locationKey: "return_output",
    payload: { blockId: "bucket_items" },
  })
  yield ctx.record({
    type: "memory.release",
    locationKey: "return_output",
    payload: { blockId: "buckets" },
  })

  yield ctx.record({
    type: "execution.completed",
    locationKey: "return_output",
    payload: {
      summary: `Bucket Sort (${bucketCount} buckets) sorted ${n} integer(s) into [${output.map((x) => x.value).join(", ")}] with stability preserved.`,
      completedIndices: output.map((_, idx) => idx),
    },
  })
}

export const bucketSortAlgorithm: AlgorithmDefinition<
  BucketSortInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "bucket-sort",
  version: 1,
  name: "Bucket Sort",
  category: "sorting",
  description:
    "Distribute values into ordered equal-width integer buckets, stably sort each bucket using nested Insertion Sort, and collect the results.",
  difficulty: "intermediate",
  inputSchema: bucketSortInputSchema,
  defaultInput: {
    values: [...BUCKET_SORT_DEFAULT_INPUT],
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Array integers (-999,999 to 999,999)",
      description:
        "Signed integers supported across equal-width buckets (0 to 128 items).",
      minLength: 0,
      maxLength: BUCKET_MAX_ARRAY_LENGTH,
      minValue: BUCKET_MIN_VALUE,
      maxValue: BUCKET_MAX_VALUE,
    },
  ],
  supportedPresets: [
    "classic-bucket",
    "uniform",
    "clustered",
    "skewed",
    "bimodal",
    "ascending",
    "descending",
    "high-duplicates",
    "all-equal",
    "mixed-signed",
    "sparse-range",
    "single-bucket",
    "single-element",
    "empty-input",
  ],
  limits: {
    minArrayLength: 0,
    maxArrayLength: BUCKET_MAX_ARRAY_LENGTH,
    maxTraceEvents: 100_000,
  },
  rendererId: "bucket-pipeline",
  supportedRenderers: [
    "bucket-pipeline",
    "range-partition",
    "bucket-distribution",
    "bucket-density",
    "local-sort",
    "bucket-collection",
    "memory",
  ],
  metricKeys: [
    "rangeComparisons",
    "bucketAllocations",
    "bucketMappings",
    "distributionWrites",
    "localComparisons",
    "shifts",
    "insertions",
    "localArrayWrites",
    "outputWrites",
    "completedBuckets",
    "nonemptyBuckets",
    "maxBucketOccupancy",
    "swaps",
    "auxiliaryStorageUnits",
  ],
  defaultVariant: "auto",
  variants: [
    {
      id: "auto",
      label: "Automatic (ceil(sqrt(n)))",
      description: "Educational heuristic choosing clamp(1, 32, ceil(sqrt(n))) buckets.",
    },
    {
      id: "buckets-1",
      label: "1 bucket (degenerate)",
      description: "Places all items in B0, reducing to pure Insertion Sort.",
    },
    {
      id: "buckets-4",
      label: "4 buckets",
      description: "Manual 4 equal-width integer buckets.",
    },
    {
      id: "buckets-5",
      label: "5 buckets (guided classic)",
      description: "Canonical 5-bucket configuration for [42, 12, 78, 35, 91, 24, 63, 17].",
    },
    {
      id: "buckets-8",
      label: "8 buckets",
      description: "Manual 8 equal-width integer buckets.",
    },
    {
      id: "buckets-16",
      label: "16 buckets",
      description: "High bucket granularity for larger arrays.",
    },
    {
      id: "buckets-32",
      label: "32 buckets (max)",
      description: "Maximum manual 32 equal-width bucket configuration.",
    },
  ],
  createInitialState(input, _seed, variant) {
    const { bucketCount } = resolveBucketConfig(
      input.values.length,
      variant,
      input.bucketCount,
    )
    const baseState = createInitialArrayState(
      input.values,
      `Ready to execute Equal-Width Bucket Sort (${bucketCount} buckets).`,
      variant ?? "auto",
    )
    const bucketState = createInitialBucketSortState(
      baseState.items,
      variant,
      input.bucketCount,
    )
    return {
      ...baseState,
      totalPossiblePasses: bucketCount,
      bucketState,
      variables: buildBucketVariableSnapshot({
        n: input.values.length,
        bucketCount,
        min: null,
        max: null,
        rangeSize: null,
        i: null,
        activeValue: null,
        mappedBucket: null,
        distributedCount: 0,
        completedBuckets: 0,
        collectedCount: 0,
      }),
    }
  },
  execute(input, ctx, variant) {
    return executeBucketSort(input, ctx, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: {
    bestTime: "Theta(n + k)",
    averageTime: "Theta(n + k + n^2/k)",
    worstTime: "Theta(n^2 + k)",
    auxiliarySpace: "Theta(n + k)",
    stable: true,
    inPlace: false,
    adaptive: true,
    online: false,
    recursive: false,
    strategy: "distribution",
    comparisonModel: "hybrid",
    localSorter: "insertion-sort",
    assumptions: [
      "Signed integers validated within [-999,999, 999,999]",
      "Equal-width non-overlapping inclusive bucket partitions over [min, max]",
      "Nested shift-based stable Insertion Sort (zero physical swaps) per bucket of length >= 2",
      "Under uniform distribution with k proportional to n, expected time is Theta(n); extreme clustering degrades toward Theta(n^2 + k)",
    ],
    explanation:
      "Bucket Sort scans [min, max] to partition the inclusive integer domain into k ordered ranges, appends keys stably into buckets, sorts each bucket with Insertion Sort, and collects buckets B0 -> B(k-1).",
  },
  sourceCode: getBucketSortSourceCode(),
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
  learning: BUCKET_SORT_LEARNING_METADATA,
}
