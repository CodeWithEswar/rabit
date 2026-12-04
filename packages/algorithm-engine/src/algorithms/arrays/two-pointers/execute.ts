import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  createOccupiedStorage,
  slotsToLogicalArray,
} from "../../../structures/arrays/array-storage"
import { reverseRangeKernel } from "../../../structures/arrays/reverse-range"
import {
  executeMoveZeroes,
  executeRemoveDuplicates,
  executeRemoveElement,
} from "./compaction"
import { executeCycleDetection } from "./cycle-detection"
import {
  emitTwoPointersInit,
  emitTwoPointersResult,
  emptyResultBase,
} from "./helpers"
import {
  executeOppositeDirectionDemo,
  executePairSum,
  executeSameDirectionDemo,
} from "./pair-sum"
import { executePalindromeCheck } from "./palindrome"
import { normalizeTwoPointerMode, twoPointersInputSchema, type TwoPointersInput } from "./schema"
import {
  executeMergeSorted,
  executeSortedIntersection,
  executeSortedSquares,
} from "./sorted-ops"
import { executeTripletSum } from "./triplet-sum"
import { executeContainerWater, executeTrappingRainWater } from "./water"

function* executeReversalViaSharedKernel(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const n = parsed.values.length
  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      left: n > 0 ? 0 : null,
      right: n > 0 ? n - 1 : null,
    },
    detail: {
      title: `Initialize In-Place Reversal (${parsed.reversalStrategy})`,
      formula: n > 0 ? `reverseRange([0..${n - 1}])` : "n = 0",
      detail: "Reusing Rabit's shared reverseRangeKernel for bidirectional in-place mirroring.",
      decision: "init",
    },
  })

  const slots = createOccupiedStorage(parsed.values, n, "tp")
  const kernelOut = yield* reverseRangeKernel({
    slots,
    logicalLength: n,
    start: 0,
    end: n - 1,
    strategy: parsed.reversalStrategy,
    countInitialPointers: true,
    context,
  })
  const reversed = slotsToLogicalArray(slots, n)
  const result = emptyResultBase("array-reversal")
  result.foundMatch = true
  result.outputValues = reversed
  result.summary = `Reversed ${n} elements in ${kernelOut.swaps} swaps -> [${reversed.join(", ")}].`
  result.formula = `swaps = ${kernelOut.swaps}, output = [${reversed.join(", ")}]`

  yield* emitTwoPointersResult({
    context,
    mode: "array-reversal",
    result,
    finalValues: reversed,
    detail: {
      title: "Array reversal complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}

export function* executeTwoPointers(
  rawInput: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const initialParsed = twoPointersInputSchema.parse(rawInput)
  const effectiveMode =
    variant &&
    variant !== "default" &&
    (variant !== "pair-sum" || (rawInput as { mode?: string } | undefined)?.mode === undefined)
      ? normalizeTwoPointerMode(variant)
      : initialParsed.mode

  const parsed: TwoPointersInput =
    effectiveMode === initialParsed.mode
      ? initialParsed
      : twoPointersInputSchema.parse({
          ...rawInput,
          mode: effectiveMode,
        })

  switch (parsed.mode) {
    case "pair-sum":
      yield* executePairSum(parsed, context)
      return
    case "opposite-direction":
      yield* executeOppositeDirectionDemo(parsed, context)
      return
    case "same-direction":
      yield* executeSameDirectionDemo(parsed, context)
      return
    case "triplet-sum":
      yield* executeTripletSum(parsed, context)
      return
    case "array-reversal":
      yield* executeReversalViaSharedKernel(parsed, context)
      return
    case "palindrome":
      yield* executePalindromeCheck(parsed, context)
      return
    case "remove-duplicates":
      yield* executeRemoveDuplicates(parsed, context)
      return
    case "remove-element":
      yield* executeRemoveElement(parsed, context)
      return
    case "move-zeroes":
      yield* executeMoveZeroes(parsed, context)
      return
    case "merge-sorted":
      yield* executeMergeSorted(parsed, context)
      return
    case "sorted-intersection":
      yield* executeSortedIntersection(parsed, context)
      return
    case "sorted-squares":
      yield* executeSortedSquares(parsed, context)
      return
    case "container-water":
      yield* executeContainerWater(parsed, context)
      return
    case "trapping-rain-water":
      yield* executeTrappingRainWater(parsed, context)
      return
    case "cycle-detection":
      yield* executeCycleDetection(parsed, context)
      return
  }
}
