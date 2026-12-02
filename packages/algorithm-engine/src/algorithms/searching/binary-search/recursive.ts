import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  createRecursionFrameId,
  type RecursionBranchSide,
} from "../../../structures/recursion/call-frame"
import { explainDirectionChoice, explainMidpointCalc } from "./explanations"
import { makeRangeIndices } from "./iterative"

function* searchRecursiveFrame(
  values: readonly number[],
  target: number,
  low: number,
  high: number,
  depth: number,
  parentId: string | null,
  side: RecursionBranchSide,
  context: ExecutionContextInterface<ExecutionEvent>,
  stats: { comparisons: number; probes: number },
): Generator<ExecutionEvent, number, void> {
  const exclusiveHi = high >= low ? high + 1 : low
  const frameId = createRecursionFrameId(
    "binarySearch",
    depth,
    low,
    exclusiveHi,
    side,
  )

  yield context.record({
    type: "recursion.entered",
    locationKey: "signature",
    payload: {
      frameId,
      parentId,
      depth,
      functionName: "binarySearch",
      lo: low,
      hi: high,
      values: low <= high ? values.slice(low, high + 1) : [],
      side,
    },
    explanation: {
      key: "recursion.entered",
      summary: `Enter binarySearch(low=${low}, high=${high}) at recursion depth ${depth}.`,
    },
  })

  yield context.record({
    type: "search.range_initialized",
    locationKey: "base_case",
    payload: {
      low,
      high,
      convention: "inclusive",
    },
  })

  if (low > high) {
    yield context.record({
      type: "recursion.base_case",
      locationKey: "base_case",
      payload: {
        frameId,
        lo: low,
        hi: high,
      },
      explanation: {
        key: "recursion.base_case",
        summary: `Base case reached (low=${low} > high=${high}): return -1.`,
      },
    })

    yield context.record({
      type: "search.range_exhausted",
      locationKey: "base_case",
      payload: {
        mode: "standard",
        visitedCount: stats.probes,
        matchCount: 0,
      },
    })

    yield context.record({
      type: "recursion.returned",
      locationKey: "base_case",
      payload: {
        frameId,
        parentId,
        depth,
        lo: low,
        hi: high,
        sortedValues: [],
      },
      explanation: {
        key: "recursion.returned",
        summary: `Return -1 from binarySearch(${low}, ${high}).`,
      },
    })

    return -1
  }

  const mid = low + Math.floor((high - low) / 2)
  const value = values[mid]!
  stats.probes += 1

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
    metricDeltas: { reads: 1 },
    payload: { index: mid, value },
  })

  stats.comparisons += 1
  if (value === target) {
    yield context.record({
      type: "element.compare",
      locationKey: "check_equal",
      metricDeltas: { comparisons: 1, equalityComparisons: 1 },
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

    yield context.record({
      type: "recursion.returned",
      locationKey: "return_match",
      payload: {
        frameId,
        parentId,
        depth,
        lo: low,
        hi: high,
        sortedValues: values.slice(low, high + 1),
      },
      explanation: {
        key: "recursion.returned",
        summary: `Return matched index ${mid} from depth ${depth}.`,
      },
    })

    return mid
  }

  yield context.record({
    type: "element.compare",
    locationKey: "check_equal",
    metricDeltas: { comparisons: 1, equalityComparisons: 1 },
    payload: {
      leftIndex: mid,
      rightIndex: mid,
      leftValue: value,
      rightValue: target,
      outcome: value < target ? "lt" : "gt",
    },
  })

  stats.comparisons += 1
  if (value < target) {
    yield context.record({
      type: "element.compare",
      locationKey: "check_less",
      metricDeltas: { comparisons: 1, orderingComparisons: 1 },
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
      locationKey: "recurse_right",
      payload: {
        mid,
        midValue: value,
        target,
        direction: "right",
        reason: explainDirectionChoice("standard", mid, value, target),
      },
    })

    const eliminated = makeRangeIndices(low, mid)
    if (eliminated.length > 0) {
      yield context.record({
        type: "search.range_eliminated",
        locationKey: "recurse_right",
        metricDeltas: { eliminatedElements: eliminated.length },
        payload: {
          eliminatedIndices: eliminated,
          side: "left",
          low: mid + 1,
          high,
        },
      })
    }

    const childFrameId = createRecursionFrameId(
      "binarySearch",
      depth + 1,
      mid + 1,
      high >= mid + 1 ? high + 1 : mid + 1,
      "right",
    )
    yield context.record({
      type: "recursion.child_started",
      locationKey: "recurse_right",
      payload: {
        parentId: frameId,
        childId: childFrameId,
        branch: "right",
        lo: mid + 1,
        hi: high,
      },
      explanation: {
        key: "recursion.child_started",
        summary: `Recurse right on [${mid + 1}, ${high}].`,
      },
    })

    const resultIndex = yield* searchRecursiveFrame(
      values,
      target,
      mid + 1,
      high,
      depth + 1,
      frameId,
      "right",
      context,
      stats,
    )

    yield context.record({
      type: "recursion.returned",
      locationKey: "recurse_right",
      payload: {
        frameId,
        parentId,
        depth,
        lo: low,
        hi: high,
        sortedValues: values.slice(low, high + 1),
      },
      explanation: {
        key: "recursion.returned",
        summary: `Unwind depth ${depth}: propagate result ${resultIndex}.`,
      },
    })

    return resultIndex
  }

  yield context.record({
    type: "element.compare",
    locationKey: "check_less",
    metricDeltas: { comparisons: 1, orderingComparisons: 1 },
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
    locationKey: "recurse_left",
    payload: {
      mid,
      midValue: value,
      target,
      direction: "left",
      reason: explainDirectionChoice("standard", mid, value, target),
    },
  })

  const eliminated = makeRangeIndices(mid, high)
  if (eliminated.length > 0) {
    yield context.record({
      type: "search.range_eliminated",
      locationKey: "recurse_left",
      metricDeltas: { eliminatedElements: eliminated.length },
      payload: {
        eliminatedIndices: eliminated,
        side: "right",
        low,
        high: mid - 1,
      },
    })
  }

  const childFrameId = createRecursionFrameId(
    "binarySearch",
    depth + 1,
    low,
    mid - 1 >= low ? mid : low,
    "left",
  )
  yield context.record({
    type: "recursion.child_started",
    locationKey: "recurse_left",
    payload: {
      parentId: frameId,
      childId: childFrameId,
      branch: "left",
      lo: low,
      hi: mid - 1,
    },
    explanation: {
      key: "recursion.child_started",
      summary: `Recurse left on [${low}, ${mid - 1}].`,
    },
  })

  const resultIndex = yield* searchRecursiveFrame(
    values,
    target,
    low,
    mid - 1,
    depth + 1,
    frameId,
    "left",
    context,
    stats,
  )

  yield context.record({
    type: "recursion.returned",
    locationKey: "recurse_left",
    payload: {
      frameId,
      parentId,
      depth,
      lo: low,
      hi: high,
      sortedValues: values.slice(low, high + 1),
    },
    explanation: {
      key: "recursion.returned",
      summary: `Unwind depth ${depth}: propagate result ${resultIndex}.`,
    },
  })

  return resultIndex
}

export function* runRecursiveBinarySearch(
  values: readonly number[],
  target: number,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, { index: number; comparisons: number; probes: number }, void> {
  const stats = { comparisons: 0, probes: 0 }
  const index = yield* searchRecursiveFrame(
    values,
    target,
    0,
    values.length - 1,
    0,
    null,
    "root",
    context,
    stats,
  )
  return { index, comparisons: stats.comparisons, probes: stats.probes }
}
