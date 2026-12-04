import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { assertSafeSuffixInteger } from "./schema"

/**
 * Builds an inclusive suffix sum array S of length n where S[i] = sum(A[i..n-1]).
 * Exact metrics for n > 0: inputReads = n, suffixReads = n - 1, additions = n - 1, suffixWrites = n.
 */
export function* buildInclusiveSuffixWithTrace(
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
        representation: "inclusive",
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
      representation: "inclusive",
    },
  })

  const last = values[n - 1]!
  suffix[n - 1] = last
  yield context.record({
    type: "suffix.operand.read",
    locationKey: "suffix.read-input",
    metricDeltas: {
      reads: 1,
      inputReads: 1,
    },
    payload: {
      inputIndex: n - 1,
      inputValue: last,
      nextSuffixIndex: null,
      nextSuffixValue: null,
    },
  })
  yield context.record({
    type: "suffix.value.computed",
    locationKey: "suffix.write",
    metricDeltas: {
      writes: 1,
      suffixWrites: 1,
    },
    payload: {
      index: n - 1,
      value: last,
      inputValue: last,
      nextSuffixValue: null,
      formulaText: `S[${n - 1}] = A[${n - 1}] = ${last}`,
      isSentinel: false,
    },
  })

  for (let i = n - 2; i >= 0; i--) {
    const aVal = values[i]!
    const nextVal = suffix[i + 1]!
    yield context.record({
      type: "suffix.operand.read",
      locationKey: "suffix.read-next",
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
      `inclusive suffix addition at index ${i}`,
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
      representation: "inclusive",
      suffix: [...suffix],
    },
  })

  return suffix
}
