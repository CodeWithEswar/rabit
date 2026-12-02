import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { explainDirectionChoice, explainMidpointCalc } from "./explanations"
import { makeRangeIndices, type BoundedBinarySearchOptions } from "./iterative"

export function* runOccurrenceBoundarySearch(
  values: readonly number[],
  target: number,
  boundary: "first" | "last",
  context: ExecutionContextInterface<ExecutionEvent>,
  phaseLabel?: "first" | "last",
  options?: BoundedBinarySearchOptions,
): Generator<ExecutionEvent, { index: number; comparisons: number; probes: number }, void> {
  const n = values.length
  let low = options?.low ?? 0
  let high = options?.high ?? n - 1
  const trackChild = Boolean(options?.trackExponentialChildMetrics)
  const visitedSet = options?.trackUniqueVisited
  let result = -1
  let comparisons = 0
  let probes = 0

  yield context.record({
    type: "search.range_initialized",
    locationKey: "init_bounds",
    payload: {
      low,
      high,
      convention: "inclusive",
      phaseLabel,
    },
  })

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

      const prevCandidate = result === -1 ? null : result
      result = mid

      yield context.record({
        type: "search.candidate_updated",
        locationKey: "record_candidate",
        metricDeltas: { candidateUpdates: 1, matchesFound: prevCandidate === null ? 1 : 0 },
        payload: {
          candidateIndex: mid,
          previousCandidate: prevCandidate,
          mode: boundary,
        },
      })

      yield context.record({
        type: "search.direction_selected",
        locationKey: boundary === "first" ? "move_high" : "move_low",
        payload: {
          mid,
          midValue: value,
          target,
          direction: boundary === "first" ? "left" : "right",
          reason: explainDirectionChoice(boundary, mid, value, target),
        },
      })

      if (boundary === "first") {
        const eliminated = makeRangeIndices(mid + 1, high)
        const prevHigh = high
        high = mid - 1
        if (eliminated.length > 0) {
          yield context.record({
            type: "search.range_eliminated",
            locationKey: "move_high",
            metricDeltas: { eliminatedElements: eliminated.length },
            payload: { eliminatedIndices: eliminated, side: "right", low, high },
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
      } else {
        const eliminated = makeRangeIndices(low, mid - 1)
        const prevLow = low
        low = mid + 1
        if (eliminated.length > 0) {
          yield context.record({
            type: "search.range_eliminated",
            locationKey: "move_low",
            metricDeltas: { eliminatedElements: eliminated.length },
            payload: { eliminatedIndices: eliminated, side: "left", low, high },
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
      }
      continue
    }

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
          reason: explainDirectionChoice(boundary, mid, value, target),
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
          payload: { eliminatedIndices: eliminated, side: "left", low, high },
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
          reason: explainDirectionChoice(boundary, mid, value, target),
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
          payload: { eliminatedIndices: eliminated, side: "right", low, high },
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
    locationKey: "return_result",
    payload: {
      mode: boundary,
      visitedCount: probes,
      matchCount: result === -1 ? 0 : 1,
    },
  })

  return { index: result, comparisons, probes }
}

export function* runInsertionBoundSearch(
  values: readonly number[],
  target: number,
  boundMode: "lower-bound" | "upper-bound",
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, { insertionIndex: number; comparisons: number; probes: number }, void> {
  const n = values.length
  let low = 0
  let high = n
  let comparisons = 0
  let probes = 0

  yield context.record({
    type: "search.range_initialized",
    locationKey: "init_bounds",
    payload: {
      low,
      high,
      convention: "half-open",
    },
  })

  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    const value = values[mid]!
    probes += 1

    yield context.record({
      type: "search.midpoint_calculated",
      locationKey: "calc_mid",
      metricDeltas: {
        probes: 1,
        midpointCalculations: 1,
        iterations: 1,
      },
      payload: {
        low,
        high,
        mid,
        value,
        target,
        convention: "half-open",
      },
      explanation: {
        key: "search.midpoint_calculated",
        summary: explainMidpointCalc(low, high, mid, value, "half-open"),
      },
      isCheckpointHint: true,
    })

    yield context.record({
      type: "element.read",
      locationKey: "read_mid",
      metricDeltas: { reads: 1 },
      payload: { index: mid, value },
    })

    comparisons += 1
    const advanceLow =
      boundMode === "lower-bound" ? value < target : value <= target

    yield context.record({
      type: "element.compare",
      locationKey: "check_bound",
      metricDeltas: { comparisons: 1, orderingComparisons: 1 },
      payload: {
        leftIndex: mid,
        rightIndex: mid,
        leftValue: value,
        rightValue: target,
        outcome: value === target ? "eq" : value < target ? "lt" : "gt",
      },
    })

    if (advanceLow) {
      yield context.record({
        type: "search.direction_selected",
        locationKey: "move_low",
        payload: {
          mid,
          midValue: value,
          target,
          direction: "advance-right",
          reason: explainDirectionChoice(boundMode, mid, value, target),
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
          payload: { eliminatedIndices: eliminated, side: "left", low, high },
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
          convention: "half-open",
        },
      })
    } else {
      yield context.record({
        type: "search.direction_selected",
        locationKey: "move_high",
        payload: {
          mid,
          midValue: value,
          target,
          direction: "keep-left",
          reason: explainDirectionChoice(boundMode, mid, value, target),
        },
      })

      const eliminated = makeRangeIndices(mid + 1, high - 1)
      const prevHigh = high
      high = mid
      if (eliminated.length > 0) {
        yield context.record({
          type: "search.range_eliminated",
          locationKey: "move_high",
          metricDeltas: { eliminatedElements: eliminated.length },
          payload: { eliminatedIndices: eliminated, side: "right", low, high },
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
          convention: "half-open",
        },
      })
    }
  }

  yield context.record({
    type: "search.insertion_position_found",
    locationKey: "return_low",
    metricDeltas: { resultWrites: 1 },
    payload: {
      insertionIndex: low,
      target,
      mode: boundMode,
    },
  })

  return { insertionIndex: low, comparisons, probes }
}
