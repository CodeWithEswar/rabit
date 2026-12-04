import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { ReversalResult } from "../../../structures/arrays/array-reversal-state"
import {
  createOccupiedStorage,
  slotsToLogicalArray,
  type ArraySlot,
} from "../../../structures/arrays/array-storage"
import { resolveReversalRangeBounds } from "../../../structures/arrays/reverse-range"
import { runIterativeArrayReversal } from "./iterative"
import { runOutOfPlaceArrayReversal } from "./out-of-place"
import { runRecursiveArrayReversal } from "./recursive"
import {
  ARRAY_REVERSAL_INPUT_LIMITS,
  arrayReversalInputSchema,
  normalizeReversalStrategy,
  type ArrayReversalInput,
} from "./schema"

export function* executeArrayReversal(
  rawInput: ArrayReversalInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const explicitVariant =
    variant && variant !== "default" && variant !== "iterative"
      ? normalizeReversalStrategy(variant)
      : undefined

  const parsed = arrayReversalInputSchema.parse({
    ...rawInput,
    strategy:
      explicitVariant ??
      normalizeReversalStrategy(rawInput?.strategy ?? variant),
  })

  const values = [...parsed.values]
  const n = values.length
  const capacity =
    parsed.capacity ?? Math.max(n, ARRAY_REVERSAL_INPUT_LIMITS.defaultCapacity)
  const strategy = parsed.strategy
  const rangeMode =
    n === 0 ? { kind: "full" as const } : { ...parsed.rangeMode }

  const { start, end, spanLength } = resolveReversalRangeBounds(n, rangeMode)
  const expectedSwaps = Math.floor(spanLength / 2)
  const rangeLabel =
    n === 0
      ? "empty []"
      : rangeMode.kind === "full"
        ? `full [0..${n - 1}]`
        : `partial [${start}..${end}]`

  yield context.record({
    type: "execution.started",
    locationKey: "validate.range",
    payload: {
      inputSummary: `[${values.join(", ")}] | cap=${capacity} | ${strategy} | ${rangeLabel}`,
      elementCount: n,
    },
    explanation: {
      key: "execution.started",
      summary: `Validated ${strategy} reversal on ${rangeLabel} (n=${n}, C=${capacity}).`,
    },
  })

  yield context.record({
    type: "reversal.initialized",
    locationKey: "validate.range",
    metricDeltas: { peakStorageSlots: capacity },
    payload: {
      values: [...values],
      length: n,
      capacity,
      strategy,
      rangeMode,
      start,
      end,
      expectedSwaps,
    },
  })

  const inputSlots: ArraySlot[] = createOccupiedStorage(values, capacity, "el")

  let reversedArray: number[] = [...values]
  let swaps = 0
  let reads = 0
  let writes = 0
  let auxiliaryWrites = 0
  let tempAssignments = 0
  let conditionEvaluations = 0
  let pointerUpdates = 0
  let finalizedElements = 0
  let recursiveCalls = 0
  let maxRecursionDepth = 0

  if (strategy === "iterative") {
    const out = yield* runIterativeArrayReversal({
      slots: inputSlots,
      logicalLength: n,
      start,
      end,
      context,
    })
    reversedArray = slotsToLogicalArray(inputSlots, n)
    swaps = out.swaps
    reads = out.reads
    writes = out.writes
    tempAssignments = out.tempAssignments
    conditionEvaluations = out.conditionEvaluations
    pointerUpdates = out.pointerUpdates
    finalizedElements = out.finalizedIndices.length
  } else if (strategy === "recursive") {
    const out = yield* runRecursiveArrayReversal({
      slots: inputSlots,
      logicalLength: n,
      start,
      end,
      context,
    })
    reversedArray = slotsToLogicalArray(inputSlots, n)
    swaps = out.swaps
    reads = out.reads
    writes = out.writes
    tempAssignments = out.tempAssignments
    conditionEvaluations = out.conditionEvaluations
    pointerUpdates = out.pointerUpdates
    finalizedElements = out.finalizedIndices.length
    recursiveCalls = out.recursiveCalls
    maxRecursionDepth = out.maxRecursionDepth
  } else {
    const out = yield* runOutOfPlaceArrayReversal({
      inputSlots,
      logicalLength: n,
      capacity,
      start,
      end,
      context,
    })
    reversedArray = slotsToLogicalArray(out.outputSlots, n)
    reads = out.reads
    auxiliaryWrites = out.auxiliaryWrites
    pointerUpdates = n
    finalizedElements = out.finalizedIndices.length
  }

  const result: ReversalResult = {
    status: expectedSwaps === 0 && strategy !== "out-of-place" ? "trivial" : "reversed",
    strategy,
    rangeMode,
    start,
    end,
    spanLength,
    originalArray: [...values],
    reversedArray,
    swaps,
    reads,
    writes,
    auxiliaryWrites,
    tempAssignments,
    conditionEvaluations,
    pointerUpdates,
    finalizedElements,
    recursiveCalls,
    maxRecursionDepth,
    logicalLength: n,
    capacity,
  }

  yield context.record({
    type: "reversal.result",
    locationKey: "return.result",
    payload: { result },
  })

  yield context.record({
    type: "execution.completed",
    locationKey: "return.result",
    payload: {
      summary: `Completed ${strategy} reversal on ${rangeLabel}: [${reversedArray.join(", ")}] (${swaps} swaps, ${reads} reads, ${writes} writes, ${auxiliaryWrites} aux writes).`,
      completedIndices:
        n > 0 && end >= start
          ? Array.from({ length: end - start + 1 }, (_, idx) => start + idx)
          : [],
    },
  })
}
