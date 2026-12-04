import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { assertSafeSuffixInteger } from "./schema"

/**
 * Builds a sentinel-padded inclusive suffix array S of length n + 1 where S[n] = 0 and S[i] = A[i] + S[i+1].
 * For empty input A = [], returns S = [0].
 * Exact metrics for n >= 0: inputReads = n, suffixReads = n, additions = n, sentinelWrites = 1, suffixWrites = n + 1.
 */
export function* buildPaddedSuffixWithTrace(
  values: readonly number[],
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, number[], undefined> {
  const n = values.length
  const suffix = new Array<number>(n + 1)

  yield context.record({
    type: "suffix.construction.started",
    locationKey: "suffix.allocate",
    payload: {
      mode: "construction",
      representation: "padded-inclusive",
    },
  })

  suffix[n] = 0
  yield context.record({
    type: "suffix.value.computed",
    locationKey: "suffix.sentinel",
    metricDeltas: {
      writes: 1,
      suffixWrites: 1,
      sentinelWrites: 1,
    },
    payload: {
      index: n,
      value: 0,
      inputValue: null,
      nextSuffixValue: null,
      formulaText: `S[${n}] = 0 (empty suffix sentinel)`,
      isSentinel: true,
    },
  })

  for (let i = n - 1; i >= 0; i--) {
    const aVal = values[i]!
    const nextVal = suffix[i + 1]!
    yield context.record({
      type: "suffix.operand.read",
      locationKey: "suffix.read-input",
      metricDeltas: {
        reads: 2,
        inputReads: 1,
        suffixReads: 1,
      },
      payload: {
        inputIndex: i,
        inputValue: aVal,
        nextSuffixIndex: i + 1,
        nextSuffixValue: nextVal,
      },
    })

    const nextSum = assertSafeSuffixInteger(
      aVal + nextVal,
      `padded suffix addition at index ${i}`,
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
        inputValue: aVal,
        nextSuffixValue: nextVal,
        formulaText: `S[${i}] = A[${i}] (${aVal}) + S[${i + 1}] (${nextVal}) = ${nextSum}`,
      },
    })
  }

  yield context.record({
    type: "suffix.construction.completed",
    locationKey: "suffix.complete",
    payload: {
      representation: "padded-inclusive",
      suffix: [...suffix],
    },
  })

  return suffix
}
