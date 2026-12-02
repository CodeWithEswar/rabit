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
  createInitialCountingSortState,
  DEFAULT_COUNTING_MAX_RANGE,
  mapValueToCountIndex,
  validateCountingRange,
  verifyFrequencyInvariant,
  verifyPrefixInvariant,
  verifyStableOutputInvariant,
} from "../../../structures/counting/counting-state"
import { createNumericArraySchema } from "../../../validation/input-validation"
import {
  computeTheoreticalCountingSortMetrics,
  COUNTING_SORT_DEFAULT_INPUT,
  COUNTING_SORT_DUPLICATE_INPUT,
  COUNTING_SORT_EXCESSIVE_RANGE_DEMO,
  COUNTING_SORT_GUIDED_INPUT,
  COUNTING_SORT_NEGATIVE_INPUT,
  COUNTING_SORT_STABILITY_INPUT,
  COUNTING_VS_COMPARISON_ROWS,
} from "./complexity"
import {
  COUNTING_SORT_LEARNING_METADATA,
  COUNTING_SORT_PRACTICE_QUESTIONS,
} from "./learning"
import { getCountingSortSourceCode } from "./source-code"

export {
  computeTheoreticalCountingSortMetrics,
  COUNTING_SORT_DEFAULT_INPUT,
  COUNTING_SORT_DUPLICATE_INPUT,
  COUNTING_SORT_EXCESSIVE_RANGE_DEMO,
  COUNTING_SORT_GUIDED_INPUT,
  COUNTING_SORT_LEARNING_METADATA,
  COUNTING_SORT_NEGATIVE_INPUT,
  COUNTING_SORT_PRACTICE_QUESTIONS,
  COUNTING_SORT_STABILITY_INPUT,
  COUNTING_VS_COMPARISON_ROWS,
  getCountingSortSourceCode,
}
export type {
  CountingComparisonMatrixRow,
  CountingSortTheoreticalMetrics,
} from "./complexity"
export type { CountingSortPracticeQuestion } from "./learning"

export interface CountingSortInput {
  values: number[]
}

const baseArraySchema = createNumericArraySchema({
  minLength: 0,
  maxLength: 128,
  minValue: -1_000_000,
  maxValue: 1_000_000,
  integerOnly: true,
})

export const countingSortInputSchema = baseArraySchema.superRefine((data, ctx) => {
  const rangeCheck = validateCountingRange(data.values, DEFAULT_COUNTING_MAX_RANGE)
  if (!rangeCheck.ok) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["values"],
      message: rangeCheck.message,
    })
  }
})

function* executeCountingSort(
  input: CountingSortInput,
  ctx: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const n = input.values.length
  const items: ArrayItemState[] = input.values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))

  const rangeCheck = validateCountingRange(input.values, DEFAULT_COUNTING_MAX_RANGE)
  if (!rangeCheck.ok) {
    yield ctx.record({
      type: "execution.failed",
      payload: { code: rangeCheck.code, reason: rangeCheck.message },
      locationKey: "validate_range",
    })
    return
  }

  yield ctx.record({
    type: "execution.started",
    payload: {
      inputSummary: `${n} safe integer(s) · stable prefix Counting Sort`,
      elementCount: n,
    },
    locationKey: "validate_input",
  })

  yield ctx.record({
    type: "variable.set",
    payload: { name: "n", value: n, scope: "countingSort" },
    locationKey: "validate_input",
  })

  if (n === 0) {
    yield ctx.record({
      type: "execution.completed",
      payload: {
        summary: "Empty array [] returns immediately without allocating auxiliary buffers.",
        completedIndices: [],
      },
      locationKey: "empty_input",
    })
    return
  }

  // Stage 1: Range discovery [min, max] and k = max - min + 1
  yield ctx.record({
    type: "element.read",
    payload: { index: 0, value: items[0]!.value },
    metricDeltas: { reads: 1 },
    locationKey: "initialize_min_max",
  })

  let min = items[0]!.value
  let max = items[0]!.value

  yield ctx.record({
    type: "counting.range_scan_started",
    payload: {
      elementCount: n,
      initialMin: min,
      initialMax: max,
      scannedCount: 1,
    },
    locationKey: "initialize_min_max",
  })
  yield ctx.record({
    type: "variable.set",
    payload: { name: "min", value: min, scope: "countingSort" },
    locationKey: "initialize_min_max",
  })
  yield ctx.record({
    type: "variable.set",
    payload: { name: "max", value: max, scope: "countingSort" },
    locationKey: "initialize_min_max",
  })

  for (let i = 1; i < n; i++) {
    ctx.checkCancelled()
    const currentVal = items[i]!.value
    yield ctx.record({
      type: "element.read",
      payload: { index: i, value: currentVal },
      metricDeltas: { reads: 1, rangeComparisons: 2 },
      locationKey: "scan_range",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "i", value: i, scope: "scanRange" },
      locationKey: "scan_range",
    })

    if (currentVal < min) {
      const prevMin = min
      min = currentVal
      yield ctx.record({
        type: "counting.minimum_updated",
        payload: { index: i, previousMin: prevMin, nextMin: min },
        locationKey: "update_minimum",
      })
      yield ctx.record({
        type: "variable.set",
        payload: { name: "min", value: min, scope: "countingSort" },
        locationKey: "update_minimum",
      })
    }

    if (currentVal > max) {
      const prevMax = max
      max = currentVal
      yield ctx.record({
        type: "counting.maximum_updated",
        payload: { index: i, previousMax: prevMax, nextMax: max },
        locationKey: "update_maximum",
      })
      yield ctx.record({
        type: "variable.set",
        payload: { name: "max", value: max, scope: "countingSort" },
        locationKey: "update_maximum",
      })
    }
  }

  const k = max - min + 1
  yield ctx.record({
    type: "counting.range_calculated",
    payload: {
      elementCount: n,
      min,
      max,
      range: k,
      distinctCount: rangeCheck.distinctCount,
    },
    isCheckpointHint: true,
    locationKey: "calculate_range",
  })
  yield ctx.record({
    type: "variable.set",
    payload: { name: "k", value: k, scope: "countingSort" },
    locationKey: "calculate_range",
  })

  // Stage 2: Count buffer allocation & zero initialization
  const count = new Array<number>(k).fill(0)
  yield ctx.record({
    type: "memory.allocate",
    payload: {
      blockId: "count",
      label: `count[0..${k - 1}]`,
      units: k,
      category: "logical-auxiliary",
      description: `Bounded count buffer spanning integer keys [${min}, ${max}]`,
    },
    locationKey: "allocate_count",
  })
  yield ctx.record({
    type: "buffer.initialized",
    payload: {
      bufferId: "count",
      size: k,
      min,
      max,
    },
    metricDeltas: { countInitWrites: k, countBufferWrites: k },
    isCheckpointHint: true,
    locationKey: "allocate_count",
  })

  // Stage 3: Frequency counting
  for (let i = 0; i < n; i++) {
    ctx.checkCancelled()
    const val = items[i]!.value
    const j = mapValueToCountIndex(val, min)

    yield ctx.record({
      type: "element.read",
      payload: { index: i, value: val },
      metricDeltas: { reads: 1 },
      locationKey: "frequency_loop",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "i", value: i, scope: "frequency" },
      locationKey: "frequency_loop",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "value", value: val, scope: "frequency" },
      locationKey: "map_value_to_index",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "j", value: j, scope: "frequency" },
      locationKey: "map_value_to_index",
    })
    yield ctx.record({
      type: "counting.frequency_selected",
      payload: { inputIndex: i, value: val, min, countIndex: j },
      locationKey: "map_value_to_index",
    })

    const prevCount = count[j]!
    const nextCount = prevCount + 1
    count[j] = nextCount
    yield ctx.record({
      type: "counting.frequency_incremented",
      payload: {
        inputIndex: i,
        value: val,
        countIndex: j,
        previousCount: prevCount,
        nextCount,
        processedInputCount: i + 1,
      },
      metricDeltas: { frequencyIncrements: 1, countBufferWrites: 1 },
      locationKey: "increment_frequency",
    })
  }

  yield ctx.record({
    type: "counting.invariant_checked",
    payload: {
      report: verifyFrequencyInvariant(count, n, "counting-frequencies"),
    },
    isCheckpointHint: true,
    locationKey: "frequency_loop",
  })

  // Stage 4: In-place prefix sum accumulation
  yield ctx.record({
    type: "counting.prefix_started",
    payload: { range: k, min, firstCount: count[0] ?? 0 },
    isCheckpointHint: true,
    locationKey: "prefix_loop",
  })

  for (let j = 1; j < k; j++) {
    ctx.checkCancelled()
    const leftVal = count[j - 1]!
    const rightVal = count[j]!
    const sumVal = leftVal + rightVal

    yield ctx.record({
      type: "variable.set",
      payload: { name: "j", value: j, scope: "prefixSum" },
      locationKey: "prefix_loop",
    })
    yield ctx.record({
      type: "counting.prefix_operands_selected",
      payload: {
        leftIndex: j - 1,
        rightIndex: j,
        leftValue: leftVal,
        rightValue: rightVal,
      },
      locationKey: "add_previous_count",
    })

    count[j] = sumVal
    yield ctx.record({
      type: "counting.prefix_updated",
      payload: {
        index: j,
        representedValue: min + j,
        previousValue: rightVal,
        addedCumulative: leftVal,
        nextValue: sumVal,
        processedPrefixCount: j,
      },
      metricDeltas: { prefixUpdates: 1, countBufferWrites: 1 },
      locationKey: "add_previous_count",
    })
  }

  yield ctx.record({
    type: "counting.invariant_checked",
    payload: {
      report: verifyPrefixInvariant(count, n, "calculating-prefix-sums"),
    },
    locationKey: "prefix_loop",
  })
  yield ctx.record({
    type: "counting.prefix_completed",
    payload: { totalElements: n, range: k },
    isCheckpointHint: true,
    locationKey: "prefix_loop",
  })

  // Stage 5: Output buffer allocation & right-to-left stable placement
  const output: (ArrayItemState | null)[] = new Array(n).fill(null)
  yield ctx.record({
    type: "memory.allocate",
    payload: {
      blockId: "output",
      label: `output[0..${n - 1}]`,
      units: n,
      category: "logical-auxiliary",
      description: "Immutable output slots storing sorted original element identities",
    },
    locationKey: "allocate_output",
  })
  yield ctx.record({
    type: "counting.output_allocated",
    payload: { size: n },
    locationKey: "allocate_output",
  })
  yield ctx.record({
    type: "counting.placement_started",
    payload: { elementCount: n, min },
    isCheckpointHint: true,
    locationKey: "reverse_input_loop",
  })

  let placedCount = 0
  for (let i = n - 1; i >= 0; i--) {
    ctx.checkCancelled()
    const el = items[i]!
    const j = mapValueToCountIndex(el.value, min)
    const cursorBefore = count[j]!
    const pos = cursorBefore - 1

    yield ctx.record({
      type: "element.read",
      payload: { index: i, value: el.value },
      metricDeltas: { reads: 1 },
      locationKey: "reverse_input_loop",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "i", value: i, scope: "placement" },
      locationKey: "reverse_input_loop",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "j", value: j, scope: "placement" },
      locationKey: "calculate_destination",
    })
    yield ctx.record({
      type: "counting.index_mapped",
      payload: { inputIndex: i, value: el.value, min, countIndex: j },
      locationKey: "calculate_destination",
    })
    yield ctx.record({
      type: "variable.set",
      payload: { name: "position", value: pos, scope: "placement" },
      locationKey: "calculate_destination",
    })
    yield ctx.record({
      type: "counting.destination_calculated",
      payload: {
        inputIndex: i,
        value: el.value,
        countIndex: j,
        cursorBefore,
        outputIndex: pos,
      },
      locationKey: "calculate_destination",
    })

    output[pos] = el
    placedCount += 1

    yield ctx.record({
      type: "buffer.write",
      payload: {
        bufferId: "output",
        inputIndex: i,
        outputIndex: pos,
        value: el.value,
        itemId: el.id,
        initialIndex: el.initialIndex,
        placedElementCount: placedCount,
      },
      metricDeltas: { outputWrites: 1, auxiliaryWrites: 1, settledElements: 1 },
      locationKey: "write_output",
    })
    yield ctx.record({
      type: "counting.element_placed",
      payload: {
        inputIndex: i,
        outputIndex: pos,
        value: el.value,
        itemId: el.id,
        initialIndex: el.initialIndex,
        placedElementCount: placedCount,
      },
      locationKey: "write_output",
    })

    count[j] = pos
    yield ctx.record({
      type: "counting.cursor_decremented",
      payload: {
        countIndex: j,
        representedValue: min + j,
        previousCursor: cursorBefore,
        nextCursor: pos,
      },
      metricDeltas: { cursorDecrements: 1, countBufferWrites: 1 },
      locationKey: "decrement_cursor",
    })
  }

  yield ctx.record({
    type: "counting.invariant_checked",
    payload: {
      report: verifyStableOutputInvariant(items, output),
    },
    locationKey: "return_output",
  })

  yield ctx.record({
    type: "execution.completed",
    payload: {
      summary: `Counting Sort completed across ${n} integer(s) over range k = ${k} (${n} frequency increments, ${Math.max(0, k - 1)} prefix updates, ${n} stable output writes).`,
      completedIndices: Array.from({ length: n }, (_, idx) => idx),
    },
    locationKey: "return_output",
  })
}

export const countingSortAlgorithm: AlgorithmDefinition<
  CountingSortInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "counting-sort",
  version: 1,
  name: "Counting Sort",
  category: "sorting",
  description:
    "Count occurrences across bounded integer range k, compute cumulative prefix sums, and place keys into a stable output buffer in O(n + k).",
  difficulty: "intermediate",
  inputSchema: countingSortInputSchema,
  defaultInput: { values: [...COUNTING_SORT_DEFAULT_INPUT] },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Integer sequence",
      description: "Safe integers (range k = max - min + 1 <= 256, 0 to 128 elements).",
      minLength: 0,
      maxLength: 128,
      minValue: -1_000_000,
      maxValue: 1_000_000,
    },
  ],
  supportedPresets: [
    "small-range",
    "high-duplicates",
    "all-equal",
    "ascending",
    "descending",
    "negative",
    "mixed-signed",
    "sparse-range",
  ],
  rendererId: "counting-pipeline",
  supportedRenderers: [
    "counting-pipeline",
    "frequency-histogram",
    "prefix-sum",
    "stable-placement",
    "memory",
  ],
  metricKeys: [
    "frequencyIncrements",
    "prefixUpdates",
    "outputWrites",
    "auxiliaryStorageUnits",
    "rangeComparisons",
    "countInitWrites",
    "cursorDecrements",
    "countBufferWrites",
  ],
  defaultVariant: "stable-prefix",
  variants: [
    {
      id: "stable-prefix",
      label: "Stable prefix (ascending)",
      description:
        "Canonical bounded dense-range Counting Sort using negative-offset mapping and right-to-left placement.",
    },
  ],
  limits: {
    minArrayLength: 0,
    maxArrayLength: 128,
    maxTraceEvents: 25_000,
  },
  createInitialState(input, _seed, variant) {
    const state = createInitialArrayState(
      input.values,
      `Ready to run stable prefix Counting Sort across ${input.values.length} integer(s).`,
      variant,
    )
    state.countingState = createInitialCountingSortState(state.items)
    return state
  },
  execute: executeCountingSort,
  reduce: applyUniversalEvent,
  complexity: {
    bestTime: "Theta(n + k)",
    averageTime: "Theta(n + k)",
    worstTime: "Theta(n + k)",
    auxiliarySpace: "Theta(n + k)",
    stable: true,
    inPlace: false,
    adaptive: false,
    online: false,
    recursive: false,
    assumptions: [
      "Requires integer keys (or keys mapped deterministically to discrete integer buckets).",
      "Dense count allocation k = max - min + 1 is bounded before allocation (maxRange = 256).",
      "Linear O(n) runtime applies when range k is O(n); large sparse ranges degrade toward Theta(k).",
    ],
    explanation:
      "Counting Sort scans min..max in Theta(n), zeros and updates k count slots, computes cumulative prefix positions in Theta(k), and writes n original element identities right-to-left into a separate output buffer.",
  },
  sourceCode: getCountingSortSourceCode(),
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
  learning: COUNTING_SORT_LEARNING_METADATA,
}
