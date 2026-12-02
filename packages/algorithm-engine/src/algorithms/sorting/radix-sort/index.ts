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
  calculatePlacementSlot,
  decrementPlacementCursor,
  incrementCountBucket,
  initializeCountBuffer,
} from "../../../structures/counting/counting-state"
import {
  computeRequiredPasses,
  createInitialRadixSortState,
  extractDigit,
  parseRadixBaseFromVariant,
  type RadixBase,
} from "../../../structures/radix/radix-state"
import { createNumericArraySchema } from "../../../validation/input-validation"
import {
  computeTheoreticalRadixSortMetrics,
  RADIX_SORT_ALL_ZEROS_INPUT,
  RADIX_SORT_BINARY_INPUT,
  RADIX_SORT_DEFAULT_INPUT,
  RADIX_SORT_HEX_INPUT,
  RADIX_SORT_MIXED_DIGITS_INPUT,
  RADIX_SORT_POWER_INPUT,
  RADIX_SORT_STABILITY_INPUT,
  RADIX_VS_COMPARISON_ROWS,
} from "./complexity"
import {
  RADIX_SORT_LEARNING_METADATA,
  RADIX_SORT_PRACTICE_QUESTIONS,
} from "./learning"
import { getRadixSortSourceCode } from "./source-code"

export {
  computeTheoreticalRadixSortMetrics,
  getRadixSortSourceCode,
  RADIX_SORT_ALL_ZEROS_INPUT,
  RADIX_SORT_BINARY_INPUT,
  RADIX_SORT_DEFAULT_INPUT,
  RADIX_SORT_HEX_INPUT,
  RADIX_SORT_LEARNING_METADATA,
  RADIX_SORT_MIXED_DIGITS_INPUT,
  RADIX_SORT_POWER_INPUT,
  RADIX_SORT_PRACTICE_QUESTIONS,
  RADIX_SORT_STABILITY_INPUT,
  RADIX_VS_COMPARISON_ROWS,
}
export type {
  RadixComparisonMatrixRow,
  RadixSortTheoreticalMetrics,
} from "./complexity"
export type { RadixSortPracticeQuestion } from "./learning"

export interface RadixSortInput {
  values: number[]
}

export const RADIX_MAX_SAFE_VALUE = 999_999

const baseArraySchema = createNumericArraySchema({
  minLength: 0,
  maxLength: 32,
  minValue: 0,
  maxValue: RADIX_MAX_SAFE_VALUE,
  integerOnly: true,
})

export const radixSortInputSchema = baseArraySchema.superRefine((data, ctx) => {
  for (let i = 0; i < data.values.length; i++) {
    const val = data.values[i]!
    if (!Number.isInteger(val) || val < 0 || val > RADIX_MAX_SAFE_VALUE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["values"],
        message: `Canonical LSD Radix Sort requires non-negative integers in [0, ${RADIX_MAX_SAFE_VALUE}] (found ${val} at index ${i}).`,
      })
      break
    }
  }
})

function buildVariableSnapshot(vars: {
  n: number
  base: RadixBase
  maxVal: number | null
  d: number
  pass: number | null
  exp: number | null
  digitPos: number | null
  i: number | null
  j: number | null
  digit: number | null
  outputIdx: number | null
}): Record<
  string,
  {
    name: string
    value: unknown
    valueType: "number" | "null"
    scope: string
  }
> {
  return {
    n: { name: "n", value: vars.n, valueType: "number", scope: "radixSort" },
    base: { name: "base", value: vars.base, valueType: "number", scope: "radixSort" },
    maxVal: {
      name: "maxVal",
      value: vars.maxVal,
      valueType: vars.maxVal === null ? "null" : "number",
      scope: "radixSort",
    },
    d: { name: "d", value: vars.d, valueType: "number", scope: "radixSort" },
    pass: {
      name: "pass",
      value: vars.pass,
      valueType: vars.pass === null ? "null" : "number",
      scope: "pass",
    },
    exp: {
      name: "exp",
      value: vars.exp,
      valueType: vars.exp === null ? "null" : "number",
      scope: "pass",
    },
    digitPos: {
      name: "digitPos",
      value: vars.digitPos,
      valueType: vars.digitPos === null ? "null" : "number",
      scope: "pass",
    },
    i: {
      name: "i",
      value: vars.i,
      valueType: vars.i === null ? "null" : "number",
      scope: "loop",
    },
    j: {
      name: "j",
      value: vars.j,
      valueType: vars.j === null ? "null" : "number",
      scope: "loop",
    },
    digit: {
      name: "digit",
      value: vars.digit,
      valueType: vars.digit === null ? "null" : "number",
      scope: "loop",
    },
    outputIdx: {
      name: "outputIdx",
      value: vars.outputIdx,
      valueType: vars.outputIdx === null ? "null" : "number",
      scope: "loop",
    },
  }
}

function* executeRadixSort(
  input: RadixSortInput,
  ctx: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const base = parseRadixBaseFromVariant(variant)
  const n = input.values.length

  for (let i = 0; i < n; i++) {
    const val = input.values[i]!
    if (!Number.isInteger(val) || val < 0 || val > RADIX_MAX_SAFE_VALUE) {
      yield ctx.record({
        type: "execution.failed",
        payload: {
          code: "RADIX_NONNEGATIVE_INTEGER_REQUIRED",
          reason: `Value ${val} at index ${i} must be an integer in [0, ${RADIX_MAX_SAFE_VALUE}].`,
        },
      })
      return
    }
  }

  let working: ArrayItemState[] = input.values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))

  yield ctx.record({
    type: "execution.started",
    locationKey: "init",
    payload: {
      inputSummary:
        n === 0
          ? "[] (empty input)"
          : `[${input.values.slice(0, 6).join(", ")}${n > 6 ? ", ..." : ""}] (${n} items, Base ${base})`,
      elementCount: n,
    },
  })

  if (n === 0) {
    yield ctx.record({
      type: "execution.completed",
      locationKey: "empty_check",
      payload: {
        summary: "Empty array requires zero scans or digit passes.",
        completedIndices: [],
      },
    })
    return
  }

  let maxVal = working[0]!.value
  yield ctx.record({
    type: "radix.max_scan_started",
    locationKey: "scan_max_init",
    payload: {
      elementCount: n,
      initialMax: maxVal,
      scannedCount: 1,
    },
    metricDeltas: { reads: 1 },
  })

  for (let i = 1; i < n; i++) {
    const current = working[i]!.value
    yield ctx.record({
      type: "element.read",
      locationKey: "scan_max_loop",
      payload: { index: i, value: current },
      metricDeltas: { reads: 1, maxScanComparisons: 1, iterations: 1 },
    })

    if (current > maxVal) {
      const prevMax = maxVal
      maxVal = current
      yield ctx.record({
        type: "radix.maximum_updated",
        locationKey: "scan_max_loop",
        payload: { index: i, previousMax: prevMax, nextMax: maxVal },
      })
    }
  }

  const totalPasses = computeRequiredPasses(maxVal, base)
  yield ctx.record({
    type: "radix.digit_count_determined",
    locationKey: "pass_loop",
    payload: { maxValue: maxVal, base, totalPasses },
  })

  yield ctx.record({
    type: "variable.set",
    locationKey: "pass_loop",
    payload: { name: "maxVal", value: maxVal, scope: "radixSort" },
  })
  yield ctx.record({
    type: "variable.set",
    locationKey: "pass_loop",
    payload: { name: "d", value: totalPasses, scope: "radixSort" },
  })

  if (totalPasses === 0) {
    yield ctx.record({
      type: "execution.completed",
      locationKey: "complete",
      payload: {
        summary: `All ${n} element(s) are 0; max = 0 requires 0 digit passes in Base ${base}.`,
        completedIndices: working.map((_, idx) => idx),
      },
    })
    return
  }

  yield ctx.record({
    type: "memory.allocate",
    locationKey: "init",
    payload: {
      blockId: "working",
      label: `working[0..${n - 1}]`,
      category: "logical-auxiliary",
      units: n,
      description: `Working pass buffer holding ${n} elements with preserved original identities.`,
    },
  })
  yield ctx.record({
    type: "memory.allocate",
    locationKey: "init",
    payload: {
      blockId: "output",
      label: `output[0..${n - 1}]`,
      category: "logical-auxiliary",
      units: n,
      description: `Stable pass destination buffer holding ${n} element slots.`,
    },
  })
  yield ctx.record({
    type: "memory.allocate",
    locationKey: "counting_init",
    payload: {
      blockId: "count",
      label: `count[0..${base - 1}]`,
      category: "logical-auxiliary",
      units: base,
      description: `Base-${base} Counting Sort digit frequency and prefix cursor buffer.`,
    },
  })

  let output: (ArrayItemState | null)[] = new Array<ArrayItemState | null>(n).fill(null)

  for (let pass = 0, exp = 1; pass < totalPasses; pass += 1, exp *= base) {
    yield ctx.record({
      type: "radix.pass_started",
      locationKey: "pass_loop",
      payload: {
        passIndex: pass,
        totalPasses,
        digitPosition: pass,
        exponent: exp,
        base,
      },
    })

    const count = initializeCountBuffer(base)
    yield ctx.record({
      type: "buffer.initialized",
      locationKey: "counting_init",
      payload: {
        bufferId: "count",
        size: base,
        min: 0,
        max: base - 1,
      },
      metricDeltas: {
        countInitWrites: base,
        countBufferWrites: base,
        writes: base,
      },
    })

    for (let i = 0; i < n; i++) {
      const item = working[i]!
      const digit = extractDigit(item.value, exp, base)
      yield ctx.record({
        type: "radix.digit_extracted",
        locationKey: "counting_freq",
        payload: {
          index: i,
          value: item.value,
          exponent: exp,
          base,
          digit,
          phase: "frequency",
        },
        metricDeltas: {
          reads: 1,
          digitExtractions: 1,
          iterations: 1,
        },
      })

      const { previousCount, nextCount } = incrementCountBucket(count, digit)
      yield ctx.record({
        type: "radix.bucket_incremented",
        locationKey: "counting_freq",
        payload: {
          index: i,
          value: item.value,
          digit,
          previousCount,
          nextCount,
        },
        metricDeltas: {
          frequencyIncrements: 1,
          countBufferWrites: 1,
          writes: 1,
        },
      })
    }

    for (let j = 1; j < base; j++) {
      const leftVal = count[j - 1]!
      const prevRight = count[j]!
      const nextRight = prevRight + leftVal
      count[j] = nextRight

      yield ctx.record({
        type: "counting.prefix_added",
        locationKey: "counting_prefix",
        payload: {
          leftIndex: j - 1,
          rightIndex: j,
          leftValue: leftVal,
          previousRightValue: prevRight,
          nextRightValue: nextRight,
        },
        metricDeltas: {
          prefixUpdates: 1,
          countBufferWrites: 1,
          writes: 1,
          iterations: 1,
        },
      })
    }

    for (let i = n - 1; i >= 0; i--) {
      const item = working[i]!
      const digit = extractDigit(item.value, exp, base)
      yield ctx.record({
        type: "radix.digit_extracted",
        locationKey: "counting_place",
        payload: {
          index: i,
          value: item.value,
          exponent: exp,
          base,
          digit,
          phase: "placement",
        },
        metricDeltas: {
          reads: 1,
          digitExtractions: 1,
          iterations: 1,
        },
      })

      const targetIndex = calculatePlacementSlot(count, digit)
      const { nextCursor } = decrementPlacementCursor(count, digit)
      output[targetIndex] = { ...item }

      yield ctx.record({
        type: "radix.output_placed",
        locationKey: "counting_place",
        payload: {
          workingIndex: i,
          outputIndex: targetIndex,
          value: item.value,
          initialIndex: item.initialIndex,
          digit,
          remainingCursor: nextCursor,
        },
        metricDeltas: {
          outputWrites: 1,
          cursorDecrements: 1,
          countBufferWrites: 1,
          writes: 2,
        },
      })
    }

    working = output.map((slot, idx) =>
      slot ? { ...slot } : { ...working[idx]! },
    )
    output = new Array<ArrayItemState | null>(n).fill(null)

    yield ctx.record({
      type: "radix.buffers_swapped",
      locationKey: "buffer_swap",
      payload: {
        passIndex: pass,
        digitPosition: pass,
        exponent: exp,
        base,
        exchangeCount: pass + 1,
      },
      metricDeltas: {
        bufferRoleExchanges: 1,
      },
    })

    const snapshotValues = working.map((item) => item.value)
    yield ctx.record({
      type: "radix.pass_completed",
      locationKey: "buffer_swap",
      isCheckpointHint: true,
      payload: {
        passIndex: pass,
        totalPasses,
        digitPosition: pass,
        exponent: exp,
        base,
        snapshotValues,
      },
      metricDeltas: {
        passes: 1,
        completedPasses: 1,
        completedDigitPasses: 1,
      },
    })

    yield ctx.record({
      type: "variable.set",
      locationKey: "buffer_swap",
      payload: { name: "pass", value: pass + 1, scope: "pass" },
    })
    yield ctx.record({
      type: "variable.set",
      locationKey: "buffer_swap",
      payload: { name: "exp", value: exp, scope: "pass" },
    })

    yield ctx.record({
      type: "checkpoint.created",
      locationKey: "buffer_swap",
      isCheckpointHint: true,
      payload: {
        reason: `Completed digit pass ${pass + 1}/${totalPasses} (exp = ${exp})`,
      },
    })
  }

  yield ctx.record({
    type: "memory.release",
    locationKey: "complete",
    payload: { blockId: "count" },
  })
  yield ctx.record({
    type: "memory.release",
    locationKey: "complete",
    payload: { blockId: "output" },
  })
  yield ctx.record({
    type: "memory.release",
    locationKey: "complete",
    payload: { blockId: "working" },
  })

  yield ctx.record({
    type: "execution.completed",
    locationKey: "complete",
    payload: {
      summary: `Radix Sort (Base ${base}) completed ${totalPasses} LSD->MSD pass(es) across ${n} integer(s) with zero element comparisons.`,
      completedIndices: working.map((_, idx) => idx),
    },
  })
}

export const radixSortAlgorithm: AlgorithmDefinition<
  RadixSortInput,
  UniversalVisualizationState,
  ExecutionEvent
> = {
  id: "radix-sort",
  version: 1,
  name: "Radix Sort",
  category: "sorting",
  description:
    "Sort non-negative integers digit-by-digit from Least Significant Digit to Most Significant Digit using stable Counting Sort passes and configurable bases.",
  difficulty: "intermediate",
  inputSchema: radixSortInputSchema,
  defaultInput: {
    values: [...RADIX_SORT_DEFAULT_INPUT],
  },
  inputFields: [
    {
      kind: "array",
      key: "values",
      label: "Input integers (0..999,999)",
      description:
        "Canonical LSD Radix Sort operates on non-negative integers 0..999,999 across up to 32 items.",
      minLength: 0,
      maxLength: 32,
      minValue: 0,
      maxValue: RADIX_MAX_SAFE_VALUE,
    },
  ],
  supportedPresets: [
    "classic-radix",
    "mixed-digits",
    "power-of-base",
    "all-zeros",
    "binary-demo",
    "hex-demo",
    "ascending",
    "descending",
    "all-equal",
    "random",
  ],
  rendererId: "radix-pipeline",
  supportedRenderers: [
    "radix-pipeline",
    "digit-extraction",
    "distribution-buckets",
    "pass-history",
    "memory",
  ],
  metricKeys: [
    "maxScanComparisons",
    "digitExtractions",
    "frequencyIncrements",
    "countInitWrites",
    "prefixUpdates",
    "cursorDecrements",
    "outputWrites",
    "countBufferWrites",
    "bufferRoleExchanges",
    "completedDigitPasses",
    "swaps",
    "auxiliaryStorageUnits",
  ],
  defaultVariant: "base-10",
  variants: [
    {
      id: "base-2",
      label: "Base 2 (Binary)",
      description: "2 buckets (0-1); sorts bit-by-bit across more lightweight passes.",
    },
    {
      id: "base-4",
      label: "Base 4 (Quaternary)",
      description: "4 buckets (0-3); pairs two binary bits per stable pass.",
    },
    {
      id: "base-8",
      label: "Base 8 (Octal)",
      description: "8 buckets (0-7); three binary bits per pass.",
    },
    {
      id: "base-10",
      label: "Base 10 (Decimal)",
      description: "Canonical 10 buckets (0-9): units, tens, hundreds, ...",
    },
    {
      id: "base-16",
      label: "Base 16 (Hexadecimal)",
      description: "16 buckets (0-F); fewer passes for large numbers.",
    },
  ],
  createInitialState(input, _seed, variant) {
    const base = parseRadixBaseFromVariant(variant)
    const n = input.values.length
    const maxVal = n === 0 ? 0 : Math.max(...input.values)
    const d = n === 0 ? 0 : computeRequiredPasses(maxVal, base)
    const baseState = createInitialArrayState(
      input.values,
      `Ready to execute LSD Radix Sort (Base ${base}).`,
      variant ?? "base-10",
    )
    const radixState = createInitialRadixSortState(baseState.items, variant)
    return {
      ...baseState,
      totalPossiblePasses: d,
      radixState,
      variables: buildVariableSnapshot({
        n,
        base,
        maxVal: null,
        d,
        pass: null,
        exp: null,
        digitPos: null,
        i: null,
        j: null,
        digit: null,
        outputIdx: null,
      }),
    }
  },
  execute(input, ctx, variant) {
    return executeRadixSort(input, ctx, variant)
  },
  reduce(state, event) {
    return applyUniversalEvent(state, event)
  },
  complexity: {
    bestTime: "Theta(n + d(n + b))",
    averageTime: "Theta(n + d(n + b))",
    worstTime: "Theta(n + d(n + b))",
    auxiliarySpace: "Theta(n + b)",
    stable: true,
    inPlace: false,
    adaptive: false,
    online: false,
    recursive: false,
    assumptions: [
      "Non-negative integers in [0, 999,999]",
      "Configurable radix base b in {2, 4, 8, 10, 16}",
      "Pass count d = ceil(log_b(max + 1)) for max > 0 (d = 0 for all-zeros)",
      "Stable Counting Sort subroutine executes at each LSD -> MSD digit pass",
    ],
    explanation:
      "LSD Radix Sort performs one stable Counting Sort pass per positional digit column from least significant to most significant, sorting arbitrary integers up to d digits in linear O(n + d(n + b)) time with zero key-to-key ordering comparisons during passes.",
  },
  sourceCode: getRadixSortSourceCode(),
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
  learning: RADIX_SORT_LEARNING_METADATA,
}
