import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { ExponentialSearchMode } from "../../../structures/search/exponential-search-state"
import { runOccurrenceBoundarySearch } from "../binary-search/boundary-search"
import { runStandardIterativeBinarySearch } from "../binary-search/iterative"

/**
 * Reuses the existing shared Binary Search kernel on an inclusive candidate subinterval
 * `[low, high]` without slicing or copying the underlying array or creating a separate clock.
 */
export function* runBoundedBinarySearchChild(params: {
  values: readonly number[]
  target: number
  low: number
  high: number
  mode: ExponentialSearchMode
  context: ExecutionContextInterface<ExecutionEvent>
  visitedSet: Set<number>
}): Generator<
  ExecutionEvent,
  { index: number; comparisons: number; probes: number },
  void
> {
  const { values, target, low, high, mode, context, visitedSet } = params
  if (mode === "first-occurrence") {
    return yield* runOccurrenceBoundarySearch(
      values,
      target,
      "first",
      context,
      "first",
      {
        low,
        high,
        trackExponentialChildMetrics: true,
        trackUniqueVisited: visitedSet,
      },
    )
  }
  return yield* runStandardIterativeBinarySearch(values, target, context, {
    low,
    high,
    trackExponentialChildMetrics: true,
    trackUniqueVisited: visitedSet,
  })
}
