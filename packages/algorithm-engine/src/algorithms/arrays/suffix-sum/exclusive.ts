import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { assertSafeSuffixInteger } from "./schema"

/**
 * Builds an unpadded exclusive suffix sum array E of length n where E[i] = sum(A[i+1..n-1]), E[n-1] = 0.
 * A[0] is never read during construction.
 * Exact metrics for n > 0: inputReads = n - 1, suffixReads = n - 1, additions = n - 1, sentinelWrites = 1, suffixWrites = n.
 */
export function* buildExclusiveSuffixWithTrace(
  values: readonly number[],
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, number[], undefined> {
  const n = values.length
  const suffix = new Array<number>(n)

  if (n === 0) {
    yield context.record({
      type: "suffix.construction.completed",
      locationKey: "suffix.complete",
      payload: {
        representation: "exclusive",
        suffix: [],
      },
    })
    return suffix
  }

  yield context.record({
    type: "suffix.construction.started",
    locationKey: "suffix.allocate",
    payload: {
      mode: "construction",
      representation: "exclusive",
    },
  })

  suffix[n - 1] = 0
  yield context.record({
    type: "suffix.value.computed",
    locationKey: "suffix.sentinel",
    metricDeltas: {
      writes: 1,
      suffixWrites: 1,
      sentinelWrites: 1,
    },
    payload: {
      index: n - 1,
      value: 0,
      inputValue: null,
      nextSuffixValue: null,
      formulaText: `E[${n - 1}] = 0 (empty suffix sentinel)`,
      isSentinel: true,
    },
  })

  for (let i = n - 2; i >= 0; i--) {
    const aNext = values[i + 1]!
    const eNext = suffix[i + 1]!
    yield context.record({
      type: "suffix.operand.read",
      locationKey: "suffix.read-next",
      metricDeltas: {
        reads: 2,
        inputReads: 1,
        suffixReads: 1,
      },
      payload: {
        inputIndex: i + 1,
        inputValue: aNext,
        nextSuffixIndex: i + 1,
        nextSuffixValue: eNext,
      },
    })

    const nextSum = assertSafeSuffixInteger(
      aNext + eNext,
      `exclusive suffix addition at index ${i}`,
    )
    suffix[i] = nextSum

    yield context.record({
      type: "suffix.value.computed",
      locationKey: "suffix.add",
      metricDeltas: {
        additions: 1,
        writes: 1,
        suffixWrites: 1,
      },
      payload: {
        index: i,
        value: nextSum,
        inputValue: aNext,
        nextSuffixValue: eNext,
        formulaText: `E[${i}] = A[${i + 1}] (${aNext}) + E[${i + 1}] (${eNext}) = ${nextSum}`,
      },
    })
  }

  yield context.record({
    type: "suffix.construction.completed",
    locationKey: "suffix.complete",
    payload: {
      representation: "exclusive",
      suffix: [...suffix],
    },
  })

  return suffix
}
