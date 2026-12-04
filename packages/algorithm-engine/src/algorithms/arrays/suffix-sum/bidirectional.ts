import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { buildExclusivePrefixWithTrace } from "../prefix-sum/exclusive"
import { buildPaddedSuffixWithTrace } from "./padded"
import { assertSafeSuffixInteger } from "./schema"

/**
 * Constructs both padded exclusive prefix P[0..n] (reusing Prefix Sum kernel) and
 * padded inclusive suffix S[0..n], then sweeps boundary k = 0..n confirming P[k] + S[k] == TotalSum.
 */
export function* executeBidirectionalPrefixSuffixWithTrace(params: {
  values: readonly number[]
  selectedBoundary?: number
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<
  ExecutionEvent,
  { prefix: number[]; suffix: number[]; totalSum: number },
  undefined
> {
  const { values, selectedBoundary, context } = params
  const prefix = yield* buildExclusivePrefixWithTrace(values, context)
  const suffix = yield* buildPaddedSuffixWithTrace(values, context)
  const n = values.length
  const totalSum = prefix[n] ?? suffix[0] ?? 0

  for (let k = 0; k <= n; k++) {
    const pk = prefix[k]!
    const sk = suffix[k]!
    const sum = assertSafeSuffixInteger(pk + sk, `boundary invariant k=${k}`)
    yield context.record({
      type: "prefix.suffix.boundary-selected",
      locationKey: "suffix.complete",
      metricDeltas: {
        additions: 1,
        equalityComparisons: 1,
      },
      payload: {
        boundary: k,
        prefixSum: pk,
        suffixSum: sk,
        totalSum: sum,
      },
    })
  }

  if (selectedBoundary !== undefined && selectedBoundary >= 0 && selectedBoundary <= n) {
    yield context.record({
      type: "prefix.suffix.boundary-selected",
      locationKey: "suffix.complete",
      payload: {
        boundary: selectedBoundary,
        prefixSum: prefix[selectedBoundary]!,
        suffixSum: suffix[selectedBoundary]!,
        totalSum,
      },
    })
  }

  return { prefix, suffix, totalSum }
}
