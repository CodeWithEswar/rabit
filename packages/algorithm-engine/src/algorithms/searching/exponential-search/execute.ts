import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { ExponentialSearchMode } from "../../../structures/search/exponential-search-state"
import { makeRangeIndices } from "../binary-search/iterative"
import { runBoundedBinarySearchChild } from "./bounded-search"
import { explainExpansionCheck, explainInitialProbe } from "./explanations"
import {
  computeExponentialCandidateInterval,
  safeNextDoubledBound,
} from "./range-expansion"
import {
  normalizeExponentialSearchMode,
  type ExponentialSearchInput,
} from "./schema"

/**
 * Canonical deterministic Exponential Search kernel matching Section 15.
 */
export function exponentialSearchCanonical(
  array: readonly number[],
  target: number,
  mode: ExponentialSearchMode = "any-match",
): number {
  const n = array.length
  if (n === 0) return -1

  const first = array[0]!
  if (first === target) return 0
  if (first > target) return -1

  let bound = 1
  while (bound < n) {
    const value = array[bound]!
    if (value >= target) {
      break
    }
    bound = safeNextDoubledBound(bound)
  }

  let low = Math.floor(bound / 2) + 1
  let high = Math.min(bound, n - 1)
  let result = -1

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    const value = array[mid]!
    if (value === target) {
      result = mid
      if (mode === "any-match") return result
      high = mid - 1
    } else if (value < target) {
      low = mid + 1
    } else {
      high = mid - 1
    }
  }

  return result
}

export function* executeExponentialSearch(
  input: ExponentialSearchInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const values = [...input.values]
  const n = values.length
  const target = input.target
  const mode = normalizeExponentialSearchMode(variant ?? input.mode)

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
      implementation: "exponential",
    },
    locationKey: "initialize",
  })

  if (n === 0) {
    yield context.record({
      type: "search.range_exhausted",
      payload: { mode, visitedCount: 0, matchCount: 0 },
      locationKey: "return_empty",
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
      locationKey: "return_empty",
    })
    yield context.record({
      type: "execution.completed",
      payload: {
        summary: `Empty array (n = 0): target ${target} not found (-1).`,
        completedIndices: [],
      },
      locationKey: "return_empty",
    })
    return
  }

  // Stage 0 — Initial index-0 check (exact metric accounting)
  const visitedSet = new Set<number>([0])
  const first = values[0]!
  yield context.record({
    type: "element.read",
    payload: { index: 0, value: first },
    metricDeltas: {
      reads: 1,
      initialProbes: 1,
      probes: 1,
      uniqueInspectedIndices: 1,
    },
    locationKey: "check_first",
  })

  let totalComparisons = 1
  if (first === target) {
    const info = explainInitialProbe(first, target)
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: 0,
        rightIndex: -1,
        leftValue: first,
        rightValue: target,
        outcome: "eq",
      },
      metricDeltas: {
        comparisons: 1,
        initialComparisons: 1,
        equalityComparisons: 1,
      },
      locationKey: "check_first",
    })
    yield context.record({
      type: "exponential.initial_probe",
      payload: {
        index: 0,
        value: first,
        target,
        matched: true,
        exceeded: false,
      },
      locationKey: "check_first",
      explanation: { key: "exponential.initial_probe", summary: info.summary },
    })
    yield context.record({
      type: "search.match_found",
      payload: { index: 0, value: first, target, mode },
      metricDeltas: { matchesFound: 1, earlyExit: 1, resultWrites: 1 },
      locationKey: "check_first",
    })
    yield context.record({
      type: "search.result_returned",
      payload: {
        mode,
        target,
        result: {
          found: true,
          index: 0,
          mode,
          terminationReason: "initial-match",
        },
        comparisons: totalComparisons,
      },
      locationKey: "check_first",
    })
    yield context.record({
      type: "execution.completed",
      payload: {
        summary: `Initial probe a[0] = ${first} matches target ${target}; returned index 0 in 1 read.`,
        completedIndices: [0],
      },
      locationKey: "check_first",
    })
    return
  }

  // Equality check was false
  yield context.record({
    type: "element.compare",
    payload: {
      leftIndex: 0,
      rightIndex: -1,
      leftValue: first,
      rightValue: target,
      outcome: first < target ? "lt" : "gt",
    },
    metricDeltas: {
      comparisons: 1,
      initialComparisons: 1,
      equalityComparisons: 1,
    },
    locationKey: "check_first",
  })

  totalComparisons += 1
  if (first > target) {
    const info = explainInitialProbe(first, target)
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: 0,
        rightIndex: -1,
        leftValue: first,
        rightValue: target,
        outcome: "gt",
      },
      metricDeltas: {
        comparisons: 1,
        initialComparisons: 1,
        orderingComparisons: 1,
      },
      locationKey: "check_first",
    })
    yield context.record({
      type: "exponential.initial_probe",
      payload: {
        index: 0,
        value: first,
        target,
        matched: false,
        exceeded: true,
      },
      locationKey: "check_first",
      explanation: { key: "exponential.initial_probe", summary: info.summary },
    })
    yield context.record({
      type: "search.range_exhausted",
      payload: { mode, visitedCount: 1, matchCount: 0 },
      locationKey: "check_first",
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
          terminationReason: "target-below-min",
        },
        comparisons: totalComparisons,
      },
      locationKey: "check_first",
    })
    yield context.record({
      type: "execution.completed",
      payload: {
        summary: `Target ${target} < a[0] (${first}): returned -1 in 1 read.`,
        completedIndices: [],
      },
      locationKey: "check_first",
    })
    return
  }

  // Ordering check resolved false (`first < target`)
  yield context.record({
    type: "element.compare",
    payload: {
      leftIndex: 0,
      rightIndex: -1,
      leftValue: first,
      rightValue: target,
      outcome: "lt",
    },
    metricDeltas: {
      comparisons: 1,
      initialComparisons: 1,
      orderingComparisons: 1,
    },
    locationKey: "check_first",
  })

  yield context.record({
    type: "exponential.initial_probe",
    payload: {
      index: 0,
      value: first,
      target,
      matched: false,
      exceeded: false,
    },
    locationKey: "check_first",
  })

  // Stage 1 — Exponential range expansion
  let bound = 1
  let previousValidBound: number | null = 0
  let doublings = 0
  let expansionStopReason = ""

  yield context.record({
    type: "exponential.expansion_started",
    payload: { initialBound: 1, elementCount: n, target },
    locationKey: "expand_loop",
  })

  while (bound < n) {
    context.checkCancelled()
    yield context.record({
      type: "exponential.bound_selected",
      payload: {
        bound,
        previousValidBound,
        inBounds: true,
        elementCount: n,
      },
      locationKey: "expand_loop",
    })

    const value = values[bound]!
    const isUnique = !visitedSet.has(bound)
    visitedSet.add(bound)

    yield context.record({
      type: "element.read",
      payload: { index: bound, value },
      metricDeltas: {
        reads: 1,
        expansionProbes: 1,
        probes: 1,
        ...(isUnique ? { uniqueInspectedIndices: 1 } : {}),
      },
      locationKey: "expand_loop",
    })

    // One value comparison per valid expansion probe: value >= target?
    totalComparisons += 1
    const stopHere = value >= target
    yield context.record({
      type: "element.compare",
      payload: {
        leftIndex: bound,
        rightIndex: -1,
        leftValue: value,
        rightValue: target,
        outcome: value === target ? "eq" : value > target ? "gt" : "lt",
      },
      metricDeltas: {
        comparisons: 1,
        expansionComparisons: 1,
        orderingComparisons: 1,
      },
      locationKey: "expand_loop",
      explanation: {
        key: "exponential.bound_checked",
        summary: explainExpansionCheck(bound, value, target),
      },
    })

    yield context.record({
      type: "exponential.bound_checked",
      payload: {
        bound,
        value,
        target,
        continueDoubling: !stopHere,
      },
      locationKey: "expand_loop",
    })

    if (stopHere) {
      expansionStopReason = `Index ${bound} contains ${value} >= ${target}. Expansion stops without missing earlier duplicates.`
      break
    }

    previousValidBound = bound
    bound = safeNextDoubledBound(bound)
    doublings += 1

    yield context.record({
      type: "exponential.bound_doubled",
      payload: {
        previousBound: previousValidBound,
        nextBound: bound,
        nextInBounds: bound < n,
        doublings,
      },
      metricDeltas: { boundDoublings: 1 },
      locationKey: "expand_loop",
    })
  }

  if (bound >= n) {
    yield context.record({
      type: "exponential.bound_selected",
      payload: {
        bound,
        previousValidBound,
        inBounds: false,
        elementCount: n,
      },
      locationKey: "expand_loop",
    })
    expansionStopReason = `Calculated bound ${bound} >= n (${n}): clamping upper candidate bound to ${n - 1} without reading out of bounds.`
  }

  yield context.record({
    type: "exponential.expansion_stopped",
    payload: {
      stoppingBound: bound,
      lastValidBound: Math.floor(bound / 2),
      outOfBounds: bound >= n,
      reason: expansionStopReason,
    },
    locationKey: "calc_candidate",
  })

  const candidate = computeExponentialCandidateInterval(bound, n)
  const eliminatedLeft =
    candidate.low > 0
      ? makeRangeIndices(0, Math.min(n - 1, candidate.low - 1))
      : []
  const eliminatedRight =
    candidate.high + 1 <= n - 1
      ? makeRangeIndices(candidate.high + 1, n - 1)
      : []
  const eliminatedCount = eliminatedLeft.length + eliminatedRight.length

  yield context.record({
    type: "exponential.candidate_range_calculated",
    payload: {
      stoppingBound: bound,
      elementCount: n,
      low: candidate.low,
      high: candidate.high,
      size: candidate.size,
      eliminatedLeftIndices: eliminatedLeft,
      eliminatedRightIndices: eliminatedRight,
    },
    metricDeltas: {
      candidateRangeSize: candidate.size,
      eliminatedElements: eliminatedCount,
    },
    locationKey: "calc_candidate",
  })

  if (candidate.size === 0) {
    yield context.record({
      type: "search.range_exhausted",
      payload: { mode, visitedCount: visitedSet.size, matchCount: 0 },
      locationKey: "return_not_found",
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
          terminationReason: "empty-candidate-interval",
        },
        comparisons: totalComparisons,
      },
      locationKey: "return_not_found",
    })
    yield context.record({
      type: "execution.completed",
      payload: {
        summary: `Empty candidate interval [${candidate.low}, ${candidate.high}]: target ${target} > array[${n - 1}], returning -1.`,
        completedIndices: [],
      },
      locationKey: "return_not_found",
    })
    return
  }

  // Stage 2 — Bounded Binary Search reuse inside [candidate.low, candidate.high]
  yield context.record({
    type: "exponential.binary_search_started",
    payload: {
      low: candidate.low,
      high: candidate.high,
      target,
      mode,
    },
    locationKey: "init_bounds",
  })

  const binaryOut = yield* runBoundedBinarySearchChild({
    values,
    target,
    low: candidate.low,
    high: candidate.high,
    mode,
    context,
    visitedSet,
  })
  totalComparisons += binaryOut.comparisons

  yield context.record({
    type: "exponential.binary_search_completed",
    payload: {
      low: candidate.low,
      high: candidate.high,
      resultIndex: binaryOut.index,
      binaryProbes: binaryOut.probes,
      binaryComparisons: binaryOut.comparisons,
    },
    locationKey: binaryOut.index >= 0 ? "return_match" : "return_not_found",
  })

  const found = binaryOut.index !== -1
  if (found && mode === "first-occurrence") {
    yield context.record({
      type: "search.match_found",
      payload: {
        index: binaryOut.index,
        value: values[binaryOut.index]!,
        target,
        mode,
      },
      metricDeltas: { resultWrites: 1 },
      locationKey: "return_match",
    })
  }

  const terminationReason = found
    ? mode === "first-occurrence"
      ? "first-occurrence-confirmed"
      : "match-found"
    : "interval-exhausted"

  yield context.record({
    type: "search.result_returned",
    payload: {
      mode,
      target,
      result: {
        found,
        index: binaryOut.index,
        mode,
        terminationReason,
      },
      comparisons: totalComparisons,
    },
    locationKey: found ? "return_match" : "return_not_found",
  })
  yield context.record({
    type: "execution.completed",
    payload: {
      summary: found
        ? `Exponential Search found ${target} at index ${binaryOut.index} (${doublings} doubling(s), ${binaryOut.probes} binary probe(s)).`
        : `Target ${target} not found (-1) inside candidate [${candidate.low}, ${candidate.high}].`,
      completedIndices: found ? [binaryOut.index] : [],
    },
    locationKey: found ? "return_match" : "return_not_found",
  })
}
