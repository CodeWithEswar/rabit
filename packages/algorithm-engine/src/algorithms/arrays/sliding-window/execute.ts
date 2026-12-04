import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { executeFixedAggregateWindow } from "./fixed-aggregate"
import {
  executeDistinctCountFixed,
  executeFirstNegativeQueue,
  executeMonotonicDequeExtrema,
} from "./queue-and-frequency-fixed"
import {
  normalizeSlidingWindowMode,
  normalizeSlidingWindowVariant,
  slidingWindowInputSchema,
  type SlidingWindowInput,
} from "./schema"
import {
  executeCharacterReplacement,
  executeKDistinctSubstring,
  executeMinimumWindowSubstring,
  executePatternAndAnagramMatching,
  executeUniqueSubstring,
} from "./text-windows"
import {
  executeMaxConsecutiveOnes,
  executeMinimumSubarraySum,
} from "./variable-numeric"

export function* executeSlidingWindow(
  rawInput: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const initialParsed = slidingWindowInputSchema.parse(rawInput)
  const rawObj = rawInput as { mode?: string; variant?: string } | undefined
  const isVariantSubstrategy =
    variant === "frequency-contraction" ||
    variant === "last-seen-jump" ||
    variant === "exact-frequency" ||
    variant === "historical-max"

  const effectiveMode =
    variant &&
    variant !== "default" &&
    !isVariantSubstrategy &&
    (variant !== "maximum-fixed-sum" || rawObj?.mode === undefined)
      ? normalizeSlidingWindowMode(variant)
      : initialParsed.mode

  const effectiveVariant = isVariantSubstrategy
    ? normalizeSlidingWindowVariant(variant, effectiveMode)
    : normalizeSlidingWindowVariant(initialParsed.variant, effectiveMode)

  const parsed: SlidingWindowInput =
    effectiveMode === initialParsed.mode &&
    effectiveVariant === initialParsed.variant
      ? initialParsed
      : slidingWindowInputSchema.parse({
          ...rawInput,
          mode: effectiveMode,
          variant: effectiveVariant,
        })

  switch (parsed.mode) {
    case "maximum-fixed-sum":
    case "minimum-fixed-sum":
    case "maximum-average":
      yield* executeFixedAggregateWindow(parsed, context)
      return
    case "first-negative":
      yield* executeFirstNegativeQueue(parsed, context)
      return
    case "distinct-count":
      yield* executeDistinctCountFixed(parsed, context)
      return
    case "sliding-maximum":
    case "sliding-minimum":
      yield* executeMonotonicDequeExtrema(parsed, context)
      return
    case "maximum-consecutive-ones":
      yield* executeMaxConsecutiveOnes(parsed, context)
      return
    case "minimum-subarray-sum":
      yield* executeMinimumSubarraySum(parsed, context)
      return
    case "longest-unique-substring":
      yield* executeUniqueSubstring(parsed, effectiveVariant, context)
      return
    case "at-most-k-distinct":
    case "exactly-k-distinct":
      yield* executeKDistinctSubstring(parsed, context)
      return
    case "permutation-in-string":
    case "find-anagrams":
      yield* executePatternAndAnagramMatching(parsed, context)
      return
    case "minimum-window-substring":
      yield* executeMinimumWindowSubstring(parsed, context)
      return
    case "character-replacement":
      yield* executeCharacterReplacement(parsed, effectiveVariant, context)
      return
  }
}
