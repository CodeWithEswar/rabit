import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { LinearSubarrayResult } from "../../../structures/arrays/kadane-state"
import {
  applySubarrayPolicy,
  isLinearCandidateBetter,
  makeLinearResult,
} from "./range-reconstruction"
import type { KadaneInput } from "./schema"

function pickBestThree(
  left: LinearSubarrayResult,
  right: LinearSubarrayResult,
  cross: LinearSubarrayResult,
): { winner: LinearSubarrayResult; comparisons: number } {
  let best = left
  let comparisons = 1
  if (isLinearCandidateBetter("maximum", right, best)) {
    best = right
  }
  comparisons += 1
  if (isLinearCandidateBetter("maximum", cross, best)) {
    best = cross
  }
  return { winner: best, comparisons }
}

export function* executeDivideAndConquerKadane(
  parsed: KadaneInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = parsed.values
  const n = a.length

  yield context.record({
    type: "kadane.initialized",
    locationKey: "kadane.initialize",
    metricDeltas: {},
    payload: {
      mode: parsed.mode,
      variant: "divide-and-conquer",
      subarrayPolicy: parsed.subarrayPolicy,
      values: a,
      detail: {
        title: "Initialize Divide-and-Conquer Maximum Subarray",
        formula: "T(n) = T(floor(n/2)) + T(ceil(n/2)) + Θ(n)",
        detail: `Recursively solves [lo, hi) halves and crossing suffix+prefix in Θ(n log n) time and Θ(log n) stack depth.`,
        decision: "initialize",
      },
    },
  })

  if (n === 0) {
    const { result, policyCompared } = applySubarrayPolicy(
      "maximum",
      parsed.subarrayPolicy,
      null,
    )
    yield context.record({
      type: "kadane.result",
      locationKey: "kadane.return",
      metricDeltas: {},
      payload: {
        linearResult: result,
        circularResult: null,
        summary: result
          ? "Empty input under allow-empty policy returns sum = 0 at [0, 0)."
          : "Empty input handled before recursion -> null.",
        detail: {
          title: result ? "Empty subarray [0, 0)" : "Empty input -> null",
          formula: result ? "sum = 0" : "null",
          detail: "Empty input terminates before entering divide-and-conquer recursion.",
          decision: "completed",
        },
        metricsDelta: policyCompared ? { policyComparisons: 1 } : {},
      },
    })
    return
  }

  const stack: Array<{ lo: number; hi: number; depth: number }> = []

  function* solve(
    lo: number,
    hi: number,
    depth: number,
  ): Generator<ExecutionEvent, LinearSubarrayResult, void> {
    stack.push({ lo, hi, depth })
    const peakDepth = stack.length

    if (hi - lo === 1) {
      const base = makeLinearResult(a[lo]!, lo, hi)
      yield context.record({
        type: "kadane.step",
        locationKey: "kadane.read",
        metricDeltas: {
          reads: 1,
          recursiveCalls: 1,
          maxRecursionDepth: peakDepth,
        },
        payload: {
          phase: "DIVIDE_CONQUER",
          activeIndex: lo,
          bestSum: base.sum,
          bestRange: { start: base.start, endExclusive: base.endExclusive },
          recursionState: {
            activeRange: { start: lo, endExclusive: hi },
            mid: null,
            leftResult: null,
            rightResult: null,
            crossingResult: null,
            selectedResult: base,
            callStack: stack.map((f) => ({ ...f })),
          },
          detail: {
            title: `Base case [${lo}, ${hi}) -> ${base.sum}`,
            formula: `A[${lo}] = ${base.sum}`,
            detail: `Single element range returns immediately at depth ${depth}.`,
            decision: "base-case",
          },
          metricsDelta: {
            elementReads: 1,
            recursiveCalls: 1,
            peakRecursionDepth: peakDepth,
          },
        },
      })
      stack.pop()
      return base
    }

    const mid = lo + Math.floor((hi - lo) / 2)
    yield context.record({
      type: "kadane.step",
      locationKey: "kadane.initialize",
      metricDeltas: {
        recursiveCalls: 1,
        maxRecursionDepth: peakDepth,
      },
      payload: {
        phase: "DIVIDE_CONQUER",
        activeIndex: mid,
        recursionState: {
          activeRange: { start: lo, endExclusive: hi },
          mid,
          leftResult: null,
          rightResult: null,
          crossingResult: null,
          selectedResult: null,
          callStack: stack.map((f) => ({ ...f })),
        },
        detail: {
          title: `Enter [${lo}, ${hi}) with midpoint ${mid}`,
          formula: `left=[${lo}, ${mid}), right=[${mid}, ${hi})`,
          detail: `Split [${lo}, ${hi}) into halves and recurse (stack depth ${depth}).`,
          decision: "enter-recursion",
        },
        metricsDelta: {
          recursiveCalls: 1,
          peakRecursionDepth: peakDepth,
        },
      },
    })

    const leftBest = yield* solve(lo, mid, depth + 1)
    const rightBest = yield* solve(mid, hi, depth + 1)

    let suffixAcc = 0
    let bestLeftSum = -Infinity
    let crossStart = mid - 1
    let crossReads = 0
    let crossAdds = 0
    let crossComps = 0

    for (let i = mid - 1; i >= lo; i--) {
      suffixAcc += a[i]!
      crossReads += 1
      crossAdds += 1
      crossComps += 1
      if (suffixAcc >= bestLeftSum) {
        bestLeftSum = suffixAcc
        crossStart = i
      }
    }

    let prefixAcc = 0
    let bestRightSum = -Infinity
    let crossEnd = mid + 1
    for (let j = mid; j < hi; j++) {
      prefixAcc += a[j]!
      crossReads += 1
      crossAdds += 1
      crossComps += 1
      if (prefixAcc > bestRightSum) {
        bestRightSum = prefixAcc
        crossEnd = j + 1
      }
    }

    const crossing = makeLinearResult(bestLeftSum + bestRightSum, crossStart, crossEnd)
    crossAdds += 1
    const { winner, comparisons } = pickBestThree(leftBest, rightBest, crossing)

    yield context.record({
      type: "kadane.step",
      locationKey: "kadane.compare-best",
      metricDeltas: {
        reads: crossReads,
        additions: crossAdds,
        comparisons: crossComps + comparisons,
        globalBestComparisons: comparisons,
        maxRecursionDepth: peakDepth,
      },
      payload: {
        phase: "DIVIDE_CONQUER",
        activeIndex: mid,
        bestSum: winner.sum,
        bestRange: { start: winner.start, endExclusive: winner.endExclusive },
        recursionState: {
          activeRange: { start: lo, endExclusive: hi },
          mid,
          leftResult: leftBest,
          rightResult: rightBest,
          crossingResult: crossing,
          selectedResult: winner,
          callStack: stack.map((f) => ({ ...f })),
        },
        detail: {
          title: `Combine [${lo}, ${hi}) -> ${winner.sum} at [${winner.start}, ${winner.endExclusive})`,
          formula: `left=${leftBest.sum}, cross=${crossing.sum}, right=${rightBest.sum}`,
          detail: `Best crossing [${crossStart}, ${crossEnd}) = ${crossing.sum}; selected [${winner.start}, ${winner.endExclusive}) = ${winner.sum}.`,
          decision: "combine",
        },
        metricsDelta: {
          elementReads: crossReads,
          additions: crossAdds,
          globalBestComparisons: comparisons,
          peakRecursionDepth: peakDepth,
        },
      },
    })

    stack.pop()
    return winner
  }

  const rawBest = yield* solve(0, n, 1)
  const { result: finalResult, policyCompared } = applySubarrayPolicy(
    "maximum",
    parsed.subarrayPolicy,
    rawBest,
  )

  yield context.record({
    type: "kadane.result",
    locationKey: "kadane.return",
    metricDeltas: {},
    payload: {
      linearResult: finalResult,
      circularResult: null,
      summary: finalResult
        ? `Divide & Conquer max subarray sum = ${finalResult.sum} at [${finalResult.start}, ${finalResult.endExclusive}).`
        : "No valid subarray found.",
      detail: {
        title: finalResult
          ? `Divide & Conquer Max = ${finalResult.sum} at [${finalResult.start}, ${finalResult.endExclusive})`
          : "Completed",
        formula: finalResult ? `sum = ${finalResult.sum}` : "null",
        detail: `Completed Θ(n log n) recursion matching Kadane's optimum.`,
        decision: "completed",
      },
      metricsDelta: policyCompared ? { policyComparisons: 1 } : {},
    },
  })
}
