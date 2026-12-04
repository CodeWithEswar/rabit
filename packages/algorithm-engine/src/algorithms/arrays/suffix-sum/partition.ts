import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { assertSafeSuffixInteger } from "./schema"

export interface PartitionResult {
  difference: number
  boundaries: number[]
}

export function computePartitionBruteForce(values: readonly number[]): {
  equalBoundaries: number[]
  minDiff: PartitionResult | null
} {
  if (values.length < 2) {
    return { equalBoundaries: [], minDiff: null }
  }
  const equalBoundaries: number[] = []
  let best = Infinity
  let bestBoundaries: number[] = []
  for (let k = 1; k < values.length; k++) {
    let left = 0
    for (let i = 0; i < k; i++) left += values[i]!
    let right = 0
    for (let i = k; i < values.length; i++) right += values[i]!
    const diff = Math.abs(left - right)
    if (left === right) equalBoundaries.push(k)
    if (diff < best) {
      best = diff
      bestBoundaries = [k]
    } else if (diff === best) {
      bestBoundaries.push(k)
    }
  }
  return {
    equalBoundaries,
    minDiff: { difference: best, boundaries: bestBoundaries },
  }
}

export function* executePartitionAnalysisWithTrace(params: {
  values: readonly number[]
  equalOnly: boolean
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<
  ExecutionEvent,
  { equalBoundaries: number[]; minResult: PartitionResult | null },
  undefined
> {
  const { values, equalOnly, context } = params
  const n = values.length
  if (n < 2) {
    return { equalBoundaries: [], minResult: null }
  }

  let total = 0
  for (let i = 0; i < n; i++) {
    total = assertSafeSuffixInteger(total + values[i]!, `partition total at ${i}`)
  }

  yield context.record({
    type: "equilibrium.total-sum.completed",
    locationKey: "partition.compute-left",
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
  let best = Infinity
  let bestBoundaries: number[] = []
  const equalBoundaries: number[] = []

  for (let k = 1; k < n; k++) {
    left = assertSafeSuffixInteger(left + values[k - 1]!, `partition left at ${k}`)
    const right = assertSafeSuffixInteger(total - left, `partition right at ${k}`)
    const difference = Math.abs(
      assertSafeSuffixInteger(left - right, `partition diff at ${k}`),
    )

    yield context.record({
      type: "partition.boundary.selected",
      locationKey: "partition.compute-left",
      metricDeltas: { partitionsEvaluated: 1 },
      payload: {
        boundary: k,
        leftSum: left,
        rightSum: right,
        totalSum: total,
      },
    })

    yield context.record({
      type: "partition.sums.computed",
      locationKey: "partition.compute-right",
      metricDeltas: {
        reads: 1,
        inputReads: 1,
        additions: 1,
        subtractions: 1,
      },
      payload: {
        boundary: k,
        leftSum: left,
        rightSum: right,
        totalSum: total,
      },
    })

    const isEqual = left === right
    yield context.record({
      type: "partition.difference.computed",
      locationKey: "partition.compare",
      metricDeltas: {
        comparisons: 1,
        equalityComparisons: 1,
      },
      payload: {
        boundary: k,
        leftSum: left,
        rightSum: right,
        difference,
        isEqual,
      },
    })

    if (isEqual) {
      equalBoundaries.push(k)
    }

    if (difference < best) {
      best = difference
      bestBoundaries = [k]
      if (!equalOnly) {
        yield context.record({
          type: "partition.best.updated",
          locationKey: "partition.update-best",
          payload: {
            bestDifference: best,
            bestBoundaries: [...bestBoundaries],
            reset: true,
          },
        })
      }
    } else if (difference === best) {
      bestBoundaries.push(k)
      if (!equalOnly) {
        yield context.record({
          type: "partition.best.updated",
          locationKey: "partition.update-best",
          payload: {
            bestDifference: best,
            bestBoundaries: [...bestBoundaries],
            reset: false,
          },
        })
      }
    }
  }

  return {
    equalBoundaries,
    minResult:
      Number.isFinite(best) && bestBoundaries.length > 0
        ? { difference: best, boundaries: bestBoundaries }
        : null,
  }
}
