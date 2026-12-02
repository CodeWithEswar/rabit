import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { explainDirectionChoice, explainMidpointCalc } from "./explanations"

export function makeRangeIndices(from: number, toInclusive: number): number[] {
  const out: number[] = []
  for (let i = from; i <= toInclusive; i++) {
    out.push(i)
  }
  return out
}

export interface BoundedBinarySearchOptions {
  low?: number
  high?: number
  trackExponentialChildMetrics?: boolean
  trackUniqueVisited?: Set<number>
}

export function* runStandardIterativeBinarySearch(
  values: readonly number[],
  target: number,
  context: ExecutionContextInterface<ExecutionEvent>,
  options?: BoundedBinarySearchOptions,
): Generator<ExecutionEvent, { index: number; comparisons: number; probes: number }, void> {
  const n = values.length
  let low = options?.low ?? 0
  let high = options?.high ?? n - 1
  const trackChild = Boolean(options?.trackExponentialChildMetrics)
  const visitedSet = options?.trackUniqueVisited
  let comparisons = 0
  let probes = 0

  yield context.record({
    type: "search.range_initialized",
    locationKey: "init_bounds",
    payload: {
      low,
      high,
      convention: "inclusive",
    },
  })

  if (n === 0 || low > high) {
    yield context.record({
      type: "search.range_exhausted",
      locationKey: "return_not_found",
      payload: {
        mode: "standard",
        visitedCount: 0,
        matchCount: 0,
      },
    })
    return { index: -1, comparisons: 0, probes: 0 }
  }

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    const value = values[mid]!
    probes += 1
    const isUnique = visitedSet ? !visitedSet.has(mid) : false
    if (visitedSet) visitedSet.add(mid)

    yield context.record({
      type: "search.midpoint_calculated",
      locationKey: "calc_mid",
      metricDeltas: {
        probes: 1,
        midpointCalculations: 1,
        iterations: 1,
        ...(trackChild ? { binaryProbes: 1, binaryIterations: 1 } : {}),
      },
      payload: {
        low,
        high,
        mid,
        value,
        target,
        convention: "inclusive",
      },
      explanation: {
        key: "search.midpoint_calculated",
        summary: explainMidpointCalc(low, high, mid, value, "inclusive"),
      },
      isCheckpointHint: true,
    })

    yield context.record({
      type: "element.read",
      locationKey: "read_mid",
      metricDeltas: {
        reads: 1,
        ...(trackChild && isUnique ? { uniqueInspectedIndices: 1 } : {}),
      },
      payload: { index: mid, value },
    })

    comparisons += 1
    if (value === target) {
      yield context.record({
        type: "element.compare",
        locationKey: "check_equal",
        metricDeltas: {
          comparisons: 1,
          equalityComparisons: 1,
          ...(trackChild ? { binaryComparisons: 1 } : {}),
        },
        payload: {
          leftIndex: mid,
          rightIndex: mid,
          leftValue: value,
          rightValue: target,
          outcome: "eq",
        },
      })

      yield context.record({
        type: "search.direction_selected",
        locationKey: "return_match",
        payload: {
          mid,
          midValue: value,
          target,
          direction: "match",
          reason: explainDirectionChoice("standard", mid, value, target),
        },
      })

      yield context.record({
        type: "search.match_found",
        locationKey: "return_match",
        metricDeltas: { matchesFound: 1, earlyExit: 1, resultWrites: 1 },
        payload: {
          index: mid,
          value,
          target,
          mode: "standard",
        },
      })

      return { index: mid, comparisons, probes }
    }

    // Equality check resolved false before testing ordering (<)
    yield context.record({
      type: "element.compare",
      locationKey: "check_equal",
      metricDeltas: {
        comparisons: 1,
        equalityComparisons: 1,
        ...(trackChild ? { binaryComparisons: 1 } : {}),
      },
      payload: {
        leftIndex: mid,
        rightIndex: mid,
        leftValue: value,
        rightValue: target,
        outcome: value < target ? "lt" : "gt",
      },
    })

    comparisons += 1
    if (value < target) {
      yield context.record({
        type: "element.compare",
        locationKey: "check_less",
        metricDeltas: {
          comparisons: 1,
          orderingComparisons: 1,
          ...(trackChild ? { binaryComparisons: 1 } : {}),
        },
        payload: {
          leftIndex: mid,
          rightIndex: mid,
          leftValue: value,
          rightValue: target,
          outcome: "lt",
        },
      })

      yield context.record({
        type: "search.direction_selected",
        locationKey: "move_low",
        payload: {
          mid,
          midValue: value,
          target,
          direction: "right",
          reason: explainDirectionChoice("standard", mid, value, target),
        },
      })

      const eliminated = makeRangeIndices(low, mid)
      const prevLow = low
      low = mid + 1

      if (eliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          locationKey: "move_low",
          metricDeltas: { eliminatedElements: eliminated.length },
          payload: {
            eliminatedIndices: eliminated,
            side: "left",
            low,
            high,
          },
        })
      }

      yield context.record({
        type: "search.boundary_updated",
        locationKey: "move_low",
        metricDeltas: { boundaryUpdates: 1 },
        payload: {
          low,
          high,
          updatedPointer: "low",
          previousValue: prevLow,
          nextValue: low,
          convention: "inclusive",
        },
      })
    } else {
      yield context.record({
        type: "element.compare",
        locationKey: "check_less",
        metricDeltas: {
          comparisons: 1,
          orderingComparisons: 1,
          ...(trackChild ? { binaryComparisons: 1 } : {}),
        },
        payload: {
          leftIndex: mid,
          rightIndex: mid,
          leftValue: value,
          rightValue: target,
          outcome: "gt",
        },
      })

      yield context.record({
        type: "search.direction_selected",
        locationKey: "move_high",
        payload: {
          mid,
          midValue: value,
          target,
          direction: "left",
          reason: explainDirectionChoice("standard", mid, value, target),
        },
      })

      const eliminated = makeRangeIndices(mid, high)
      const prevHigh = high
      high = mid - 1

      if (eliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          locationKey: "move_high",
          metricDeltas: { eliminatedElements: eliminated.length },
          payload: {
            eliminatedIndices: eliminated,
            side: "right",
            low,
            high,
          },
        })
      }

      yield context.record({
        type: "search.boundary_updated",
        locationKey: "move_high",
        metricDeltas: { boundaryUpdates: 1 },
        payload: {
          low,
          high,
          updatedPointer: "high",
          previousValue: prevHigh,
          nextValue: high,
          convention: "inclusive",
        },
      })
    }
  }

  yield context.record({
    type: "search.range_exhausted",
    locationKey: "return_not_found",
    payload: {
      mode: "standard",
      visitedCount: probes,
      matchCount: 0,
    },
  })

  return { index: -1, comparisons, probes }
}
