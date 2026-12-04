import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { EquilibriumTarget } from "../../../structures/arrays/suffix-sum-state"
import { buildExclusivePrefixWithTrace } from "../prefix-sum/exclusive"
import { buildPaddedSuffixWithTrace } from "./padded"
import { assertSafeSuffixInteger } from "./schema"

/**
 * Brute-force independent verification oracle for equilibrium indices.
 */
export function computeEquilibriumBruteForce(values: readonly number[]): number[] {
  const result: number[] = []
  for (let i = 0; i < values.length; i++) {
    let left = 0
    for (let j = 0; j < i; j++) left += values[j]!
    let right = 0
    for (let j = i + 1; j < values.length; j++) right += values[j]!
    if (left === right) result.push(i)
  }
  return result
}

/**
 * Strategy 1: Reuse exclusive prefix P and padded suffix S comparing P[i] === S[i + 1].
 */
export function* executeEquilibriumPrecomputedWithTrace(params: {
  values: readonly number[]
  target: EquilibriumTarget
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<
  ExecutionEvent,
  { indices: number[]; prefix: number[]; suffix: number[] },
  undefined
> {
  const { values, target, context } = params
  const prefix = yield* buildExclusivePrefixWithTrace(values, context)
  const suffix = yield* buildPaddedSuffixWithTrace(values, context)
  const indices: number[] = []

  for (let i = 0; i < values.length; i++) {
    const leftSum = prefix[i]!
    const rightSum = suffix[i + 1]!
    const pivotVal = values[i]!
    yield context.record({
      type: "equilibrium.pivot.selected",
      locationKey: "equilibrium.compare",
      metricDeltas: {
        reads: 2,
        suffixReads: 1,
        inputReads: 1,
      },
      payload: {
        index: i,
        value: pivotVal,
        leftSum,
        rightSum,
        strategy: "precomputed",
      },
    })

    const matched = leftSum === rightSum
    yield context.record({
      type: "equilibrium.sums.compared",
      locationKey: "equilibrium.compare",
      metricDeltas: {
        equalityComparisons: 1,
        comparisons: 1,
      },
      payload: {
        index: i,
        leftSum,
        rightSum,
        matched,
      },
    })

    if (matched) {
      indices.push(i)
      yield context.record({
        type: "equilibrium.index.found",
        locationKey: "equilibrium.record",
        metricDeltas: {
          equilibriumIndicesFound: 1,
          writes: 1,
        },
        payload: {
          index: i,
          leftSum,
          rightSum,
          indices: [...indices],
        },
      })
      if (target === "first") break
    }
  }

  return { indices, prefix, suffix }
}

/**
 * Strategy 2: O(1) extra space running total-sum and left-sum equilibrium pass.
 * Exact Section 39 metrics for all-indices variant:
 * Total pass: totalPassInputReads = n, totalPassAdditions = n
 * Scan pass: scanInputReads = n, rightSumSubtractions = 2n, equalityComparisons = n, leftSumAdditions = n, writes = k.
 */
export function* executeEquilibriumOptimizedWithTrace(params: {
  values: readonly number[]
  target: EquilibriumTarget
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, { indices: number[]; totalSum: number }, undefined> {
  const { values, target, context } = params
  const n = values.length
  let total = 0
  for (let i = 0; i < n; i++) {
    total = assertSafeSuffixInteger(total + values[i]!, `equilibrium total at ${i}`)
  }

  yield context.record({
    type: "equilibrium.total-sum.completed",
    locationKey: "equilibrium.total",
    metricDeltas: {
      reads: n,
      inputReads: n,
      additions: n,
    },
    payload: {
      totalSum: total,
      inputReads: n,
      additions: n,
    },
  })

  let left = 0
  const indices: number[] = []

  for (let i = 0; i < n; i++) {
    const val = values[i]!
    const right = assertSafeSuffixInteger(
      total - left - val,
      `equilibrium right sum at ${i}`,
    )

    yield context.record({
      type: "equilibrium.pivot.selected",
      locationKey: "equilibrium.compute-right",
      metricDeltas: {
        reads: 1,
        inputReads: 1,
        subtractions: 2,
      },
      payload: {
        index: i,
        value: val,
        leftSum: left,
        rightSum: right,
        strategy: "optimized",
      },
    })

    const matched = left === right
    yield context.record({
      type: "equilibrium.sums.compared",
      locationKey: "equilibrium.compare",
      metricDeltas: {
        equalityComparisons: 1,
        comparisons: 1,
      },
      payload: {
        index: i,
        leftSum: left,
        rightSum: right,
        matched,
      },
    })

    if (matched) {
      indices.push(i)
      yield context.record({
        type: "equilibrium.index.found",
        locationKey: "equilibrium.record",
        metricDeltas: {
          equilibriumIndicesFound: 1,
          writes: 1,
        },
        payload: {
          index: i,
          leftSum: left,
          rightSum: right,
          indices: [...indices],
        },
      })
      if (target === "first") break
    }

    left = assertSafeSuffixInteger(left + val, `equilibrium left update at ${i}`)
    yield context.record({
      type: "equilibrium.left-sum.updated",
      locationKey: "equilibrium.update-left",
      metricDeltas: {
        additions: 1,
      },
      payload: {
        index: i,
        value: val,
        nextLeftSum: left,
      },
    })
  }

  return { indices, totalSum: total }
}
