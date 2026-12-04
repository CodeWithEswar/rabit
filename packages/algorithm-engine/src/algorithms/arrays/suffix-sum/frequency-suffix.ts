import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { assertSafeSuffixInteger } from "./schema"

/**
 * Builds padded suffix frequency array F of length n + 1 where F[n] = 0 and F[i] = F[i+1] + [A[i] == target].
 * Exact Section 31 metrics: inputReads = n, equalityComparisons = n, suffixReads = n, additions = n, suffixWrites = n + 1, sentinelWrites = 1.
 */
export function* buildFrequencySuffixWithTrace(
  values: readonly number[],
  target: number,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, number[], undefined> {
  const n = values.length
  const freq = new Array<number>(n + 1)

  yield context.record({
    type: "suffix.construction.started",
    locationKey: "suffix.allocate",
    payload: {
      mode: "frequency-suffix",
      representation: "padded-inclusive",
    },
  })

  freq[n] = 0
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
      formulaText: `F[${n}] = 0 (empty suffix count)`,
      isSentinel: true,
    },
  })

  for (let i = n - 1; i >= 0; i--) {
    const val = values[i]!
    const bit: 0 | 1 = val === target ? 1 : 0
    yield context.record({
      type: "suffix.frequency.indicator-computed",
      locationKey: "suffix.read-input",
      metricDeltas: {
        reads: 1,
        inputReads: 1,
        equalityComparisons: 1,
      },
      payload: {
        index: i,
        value: val,
        target,
        bit,
      },
    })

    const nextF = freq[i + 1]!
    yield context.record({
      type: "suffix.operand.read",
      locationKey: "suffix.read-next",
      metricDeltas: {
        reads: 1,
        suffixReads: 1,
      },
      payload: {
        inputIndex: i,
        inputValue: bit,
        nextSuffixIndex: i + 1,
        nextSuffixValue: nextF,
      },
    })

    const nextCount = assertSafeSuffixInteger(
      bit + nextF,
      `frequency suffix addition at index ${i}`,
    )
    freq[i] = nextCount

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
        value: nextCount,
        inputValue: bit,
        nextSuffixValue: nextF,
        formulaText: `F[${i}] = B[${i}] (${bit}) + F[${i + 1}] (${nextF}) = ${nextCount}`,
      },
    })
  }

  yield context.record({
    type: "suffix.construction.completed",
    locationKey: "suffix.complete",
    payload: {
      representation: "padded-inclusive",
      suffix: [...freq],
    },
  })

  return freq
}
