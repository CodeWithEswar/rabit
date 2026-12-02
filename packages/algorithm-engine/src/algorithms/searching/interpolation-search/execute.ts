import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { InterpolationSearchMode } from "../../../structures/search/interpolation-search-state"
import {
  computeInterpolationEstimate,
  EQUAL_BOUNDARIES_EXPLANATION,
} from "./estimate-position"
import {
  explainBoundaryRead,
  explainFormulaStep,
  explainProbeComparison,
} from "./explanations"
import {
  normalizeInterpolationSearchMode,
  type InterpolationSearchInput,
} from "./schema"

/**
 * Canonical deterministic Interpolation Search kernel.
 * Uses BigInt intermediate multiplication to prevent numerator overflow and
 * checks both range bounds before equal-boundary constant-range resolution.
 */
export function interpolationSearchCanonical(
  array: readonly number[],
  target: number,
  mode: InterpolationSearchMode = "any-match",
): number {
  let low = 0
  let high = array.length - 1
  let result = -1

  while (low <= high) {
    const lowValue = array[low]!
    const highValue = array[high]!

    if (target < lowValue) {
      break
    }
    if (target > highValue) {
      break
    }
    if (lowValue === highValue) {
      return low
    }

    const estimate = computeInterpolationEstimate({
      low,
      high,
      lowValue,
      highValue,
      target,
    })
    if (!estimate.ok) {
      throw new RangeError(estimate.message)
    }

    const position = estimate.position
    const value = array[position]!

    if (value === target) {
      result = position
      if (mode === "any-match") {
        return result
      }
      high = position - 1
    } else if (value < target) {
      low = position + 1
    } else {
      high = position - 1
    }
  }

  return result
}

export function* executeInterpolationSearch(
  input: InterpolationSearchInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const values = [...input.values]
  const n = values.length
  const target = input.target
  const mode = normalizeInterpolationSearchMode(variant ?? input.mode)

  yield context.record({
    type: "execution.started",
    payload: {
      inputSummary:
        n <= 12
          ? `[${values.join(", ")}] target=${target} (${mode})`
          : `${n} sorted elements, target=${target} (${mode})`,
      elementCount: n,
    },
    locationKey: "initialize",
  })

  yield context.record({
    type: "search.started",
    payload: {
      target,
      mode,
      elementCount: n,
      implementation: "interpolation",
    },
    locationKey: "initialize",
  })

  if (n === 0) {
    yield context.record({
      type: "search.range_exhausted",
      payload: {
        mode,
        visitedCount: 0,
        matchCount: 0,
      },
      locationKey: "return-result",
    })
    yield context.record({
      type: "search.result_returned",
      payload: {
        mode,
        target,
        result: {
          found: false,
          index: -1,
          mode,
          terminationReason: "empty-array",
        },
        comparisons: 0,
      },
      locationKey: "return-result",
    })
    yield context.record({
      type: "execution.completed",
      payload: {
        summary: `Empty array (n = 0): target ${target} not found (-1).`,
        completedIndices: [],
      },
      locationKey: "return-result",
    })
    return
  }

  let low = 0
  let high = n - 1
  let result = -1
  let iteration = 0
  let totalComparisons = 0
  let probes = 0
  let equalBoundaryResolved = false
  let terminationReason:
    | "match-found"
    | "first-occurrence-confirmed"
    | "equal-boundaries"
    | "target-below-min"
    | "target-above-max"
    | "interval-exhausted" = "interval-exhausted"

  while (low <= high) {
    context.checkCancelled()
    iteration += 1
    const lowValue = values[low]!
    const highValue = values[high]!

    yield context.record({
      type: "interpolation.boundaries_read",
      payload: {
        iteration,
        low,
        high,
        lowValue,
        highValue,
        target,
      },
      metricDeltas: { iterations: 1, reads: 2, boundaryReads: 2 },
      locationKey: "range-check",
      explanation: {
        key: "interpolation.boundaries_read",
        summary: explainBoundaryRead(low, high, lowValue, highValue, iteration),
      },
    })

    // 1. Lower-bound check
    totalComparisons += 1
    const belowMin = target < lowValue
    yield context.record({
      type: "interpolation.lower_bound_checked",
      payload: {
        iteration,
        low,
        lowValue,
        target,
        outOfRange: belowMin,
      },
      metricDeltas: {
        comparisons: 1,
        targetRangeComparisons: 1,
        orderingComparisons: 1,
      },
      locationKey: "range-check",
    })

    if (belowMin) {
      terminationReason =
        result !== -1 ? "first-occurrence-confirmed" : "target-below-min"
      break
    }

    // 2. Upper-bound check
    totalComparisons += 1
    const aboveMax = target > highValue
    yield context.record({
      type: "interpolation.upper_bound_checked",
      payload: {
        iteration,
        high,
        highValue,
        target,
        outOfRange: aboveMax,
      },
      metricDeltas: {
        comparisons: 1,
        targetRangeComparisons: 1,
        orderingComparisons: 1,
      },
      locationKey: "range-check",
    })

    if (aboveMax) {
      terminationReason =
        result !== -1 ? "first-occurrence-confirmed" : "target-above-max"
      break
    }

    // 3. Equal-boundary check (division-by-zero protection)
    totalComparisons += 1
    const equalBounds = lowValue === highValue
    yield context.record({
      type: "interpolation.equal_boundaries_checked",
      payload: {
        iteration,
        low,
        high,
        lowValue,
        highValue,
        equal: equalBounds,
        explanation: EQUAL_BOUNDARIES_EXPLANATION,
      },
      metricDeltas: {
        comparisons: 1,
        boundaryEqualityComparisons: 1,
        equalityComparisons: 1,
      },
      locationKey: "equal-boundaries",
    })

    if (equalBounds) {
      result = low
      equalBoundaryResolved = true
      terminationReason = "equal-boundaries"
      yield context.record({
        type: "interpolation.constant_range_resolved",
        payload: {
          iteration,
          low,
          high,
          value: lowValue,
          target,
        },
        metricDeltas: { matchesFound: 1 },
        locationKey: "equal-boundaries",
      })
      yield context.record({
        type: "search.result_returned",
        payload: {
          mode,
          target,
          result: {
            found: true,
            index: result,
            mode,
            terminationReason: "equal-boundaries",
          },
          comparisons: totalComparisons,
        },
        locationKey: "equal-boundaries",
      })
      yield context.record({
        type: "execution.completed",
        payload: {
          summary: `Equal boundaries a[${low}] === a[${high}] = ${lowValue} match target ${target}; returned index ${result} with 0 divisions.`,
          completedIndices: [result],
        },
        locationKey: "equal-boundaries",
      })
      return
    }

    // 4. Formula stage breakdown
    const estimate = computeInterpolationEstimate({
      low,
      high,
      lowValue,
      highValue,
      target,
    })
    if (!estimate.ok) {
      throw new RangeError(estimate.message)
    }

    yield context.record({
      type: "interpolation.numerator_calculated",
      payload: {
        iteration,
        low,
        high,
        lowValue,
        target,
        valueDifference: estimate.valueDifference,
        indexSpan: estimate.indexSpan,
        numerator: estimate.numerator,
      },
      locationKey: "estimate-position",
    })

    yield context.record({
      type: "interpolation.denominator_calculated",
      payload: {
        iteration,
        lowValue,
        highValue,
        denominator: estimate.denominator,
      },
      locationKey: "estimate-position",
    })

    yield context.record({
      type: "interpolation.position_calculated",
      payload: {
        iteration,
        low,
        high,
        lowValue,
        highValue,
        target,
        numerator: estimate.numerator,
        denominator: estimate.denominator,
        fractionalOffset: estimate.fractionalOffset,
        continuousPosition: estimate.continuousPosition,
        estimatedOffset: estimate.estimatedOffset,
        position: estimate.position,
      },
      metricDeltas: { positionCalculations: 1, divisionOperations: 1 },
      locationKey: "estimate-position",
      explanation: {
        key: "interpolation.position_calculated",
        summary: explainFormulaStep(estimate),
      },
    })

    const position = estimate.position
    yield context.record({
      type: "pointer.move",
      payload: {
        name: "pos",
        index: position,
        role: "pivot",
      },
      locationKey: "probe-compare",
    })

    const value = values[position]!
    probes += 1
    yield context.record({
      type: "element.read",
      payload: { index: position, value },
      metricDeltas: { reads: 1, probes: 1 },
      locationKey: "probe-compare",
    })

    // Probe equality comparison
    totalComparisons += 1
    const isMatch = value === target
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: position,
        rightIndex: -1,
        leftValue: value,
        rightValue: target,
        outcome: isMatch ? "eq" : value < target ? "lt" : "gt",
      },
      metricDeltas: {
        comparisons: 1,
        probeEqualityComparisons: 1,
        equalityComparisons: 1,
      },
      locationKey: "probe-compare",
      explanation: {
        key: "element.compare",
        summary: explainProbeComparison(position, value, target),
      },
    })

    if (isMatch) {
      const prevBest = result >= 0 ? result : null
      result = position

      if (mode === "any-match") {
        terminationReason = "match-found"
        yield context.record({
          type: "search.match_found",
          payload: { index: result, value, target, mode },
          metricDeltas: { matchesFound: 1 },
          locationKey: "update-bounds",
        })
        yield context.record({
          type: "search.early_exit",
          payload: {
            matchedIndex: result,
            value,
            comparisons: totalComparisons,
            reason: `Any-match found target ${target} at index ${result} after ${probes} probe(s).`,
          },
          locationKey: "update-bounds",
        })
        yield context.record({
          type: "search.result_returned",
          payload: {
            mode,
            target,
            result: {
              found: true,
              index: result,
              mode,
              terminationReason,
            },
            comparisons: totalComparisons,
          },
          locationKey: "update-bounds",
        })
        yield context.record({
          type: "execution.completed",
          payload: {
            summary: `Found target ${target} at index ${result} in ${iteration} iteration(s) (${probes} probe(s), ${totalComparisons} comparison(s)).`,
            completedIndices: [result],
          },
          locationKey: "update-bounds",
        })
        return
      }

      // first-occurrence mode: record provisional match and narrow left [low, position - 1]
      yield context.record({
        type: "search.best_match_updated",
        payload: {
          candidateIndex: position,
          previousCandidate: prevBest,
          value,
          target,
        },
        metricDeltas: {
          provisionalMatches: 1,
          ...(prevBest === null ? { matchesFound: 1 } : {}),
        },
        locationKey: "update-bounds",
      })

      const prevLow = low
      const prevHigh = high
      const nextHigh = position - 1
      const eliminated = nextHigh < prevHigh ? prevHigh - nextHigh : 0
      high = nextHigh
      terminationReason = "first-occurrence-confirmed"

      yield context.record({
        type: "search.boundaries_updated",
        payload: {
          previousLow: prevLow,
          previousHigh: prevHigh,
          low,
          high,
          updatedPointer: "high",
          comparisonText: `${value} === ${target} -> true (candidate [${position}])`,
          outcomeText: `Record best match ${position}; continue left in [${low}, ${high}]`,
        },
        metricDeltas: {
          boundaryUpdates: 1,
          eliminatedElements: eliminated,
        },
        locationKey: "update-bounds",
      })
      continue
    }

    // Probe ordering comparison (executed only when value !== target)
    totalComparisons += 1
    const isSmaller = value < target
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: position,
        rightIndex: -1,
        leftValue: value,
        rightValue: target,
        outcome: isSmaller ? "lt" : "gt",
      },
      metricDeltas: {
        comparisons: 1,
        probeOrderingComparisons: 1,
        orderingComparisons: 1,
      },
      locationKey: "update-bounds",
    })

    const prevLow = low
    const prevHigh = high
    if (isSmaller) {
      const nextLow = position + 1
      const eliminated = nextLow > prevLow ? nextLow - prevLow : 0
      low = nextLow
      yield context.record({
        type: "search.boundaries_updated",
        payload: {
          previousLow: prevLow,
          previousHigh: prevHigh,
          low,
          high,
          updatedPointer: "low",
          comparisonText: `${value} < ${target} -> true`,
          outcomeText: `Set low = ${low} (eliminated [${prevLow}..${low - 1}])`,
        },
        metricDeltas: {
          boundaryUpdates: 1,
          eliminatedElements: eliminated,
        },
        locationKey: "update-bounds",
      })
    } else {
      const nextHigh = position - 1
      const eliminated = nextHigh < prevHigh ? prevHigh - nextHigh : 0
      high = nextHigh
      yield context.record({
        type: "search.boundaries_updated",
        payload: {
          previousLow: prevLow,
          previousHigh: prevHigh,
          low,
          high,
          updatedPointer: "high",
          comparisonText: `${value} > ${target} -> true`,
          outcomeText: `Set high = ${high} (eliminated [${high + 1}..${prevHigh}])`,
        },
        metricDeltas: {
          boundaryUpdates: 1,
          eliminatedElements: eliminated,
        },
        locationKey: "update-bounds",
      })
    }
  }

  if (result !== -1 && !equalBoundaryResolved) {
    yield context.record({
      type: "search.match_found",
      payload: { index: result, value: values[result]!, target, mode },
      locationKey: "return-result",
    })
    yield context.record({
      type: "search.result_returned",
      payload: {
        mode,
        target,
        result: {
          found: true,
          index: result,
          mode,
          terminationReason: "first-occurrence-confirmed",
        },
        comparisons: totalComparisons,
      },
      locationKey: "return-result",
    })
    yield context.record({
      type: "execution.completed",
      payload: {
        summary: `Confirmed first occurrence of target ${target} at index ${result} after ${iteration} iteration(s).`,
        completedIndices: [result],
      },
      locationKey: "return-result",
    })
    return
  }

  yield context.record({
    type: "search.range_exhausted",
    payload: {
      mode,
      visitedCount: probes,
      matchCount: 0,
    },
    locationKey: "return-result",
  })
  yield context.record({
    type: "search.result_returned",
    payload: {
      mode,
      target,
      result: {
        found: false,
        index: -1,
        mode,
        terminationReason,
      },
      comparisons: totalComparisons,
    },
    locationKey: "return-result",
  })
  yield context.record({
    type: "execution.completed",
    payload: {
      summary: `Target ${target} not found (-1) after ${iteration} iteration(s), ${probes} probe(s), and ${totalComparisons} comparison(s).`,
      completedIndices: [],
    },
    locationKey: "return-result",
  })
}
