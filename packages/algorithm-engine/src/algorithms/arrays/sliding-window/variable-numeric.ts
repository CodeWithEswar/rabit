import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  buildSlidingWindowInvariant,
  emitSlidingWindowInit,
  emitSlidingWindowResult,
  emptySwResult,
} from "./helpers"
import type { SlidingWindowInput } from "./schema"

export function* executeMaxConsecutiveOnes(
  parsed: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = parsed.values
  const n = a.length
  const k = parsed.budgetK

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: "canonical",
    symbols: [],
    patternSymbols: [],
    locationKey: "window.initialize",
    detail: {
      title: `Initialize Max Consecutive Ones (budget K=${k})`,
      formula: `n = ${n}, zeroes <= ${k}`,
      detail: `Expand right across binary array and contract left whenever zero count exceeds ${k}.`,
      decision: "init",
    },
  })

  if (n === 0) {
    const res = emptySwResult("maximum-consecutive-ones", "canonical")
    res.found = true
    res.bestRange = { start: 0, endExclusive: 0 }
    res.bestNumericValue = 0
    res.formula = "length = 0, range = [0, 0)"
    res.summary = "Empty binary array yields maximum length 0 at [0, 0)."
    yield* emitSlidingWindowResult({
      context,
      locationKey: "window.evaluate",
      result: res,
      detail: {
        title: "Empty binary array",
        formula: res.formula,
        detail: res.summary,
        decision: "completed",
      },
    })
    return
  }

  let left = 0
  let zeroes = 0
  let bestLength = 0
  let bestStart = 0

  for (let right = 0; right < n; right++) {
    const val = a[right]!
    if (val === 0) zeroes += 1

    yield context.record({
      type: "sw.window.updated",
      locationKey: "window.expand",
      metricDeltas: { reads: 1, comparisons: 1 },
      payload: {
        phase: "EXPANDING",
        activeRange: { start: left, endExclusive: right + 1 },
        bestRange: bestLength > 0 ? { start: bestStart, endExclusive: bestStart + bestLength } : null,
        incomingIndex: right,
        outgoingIndex: null,
        zeroCount: zeroes,
        windowValid: zeroes <= k,
        detail: {
          title: `Expand right -> ${right} (val=${val})`,
          formula: `zeroes = ${zeroes} (budget = ${k})`,
          detail:
            zeroes > k
              ? `Zero count (${zeroes}) exceeded budget ${k}; contraction needed.`
              : `Included A[${right}]=${val}; zero budget remains satisfied.`,
          decision: zeroes > k ? "invalid-contract" : "valid-expand",
        },
        metricsDelta: {
          elementReads: 1,
          windowExpansions: 1,
          constraintChecks: 1,
        },
      },
    })

    while (zeroes > k) {
      const outIdx = left
      const outVal = a[outIdx]!
      if (outVal === 0) zeroes -= 1
      left += 1
      yield context.record({
        type: "sw.window.updated",
        locationKey: "window.contract",
        metricDeltas: { reads: 1, comparisons: 1 },
        payload: {
          phase: "CONTRACTING",
          activeRange: { start: left, endExclusive: right + 1 },
          bestRange: bestLength > 0 ? { start: bestStart, endExclusive: bestStart + bestLength } : null,
          incomingIndex: null,
          outgoingIndex: outIdx,
          zeroCount: zeroes,
          windowValid: zeroes <= k,
          detail: {
            title: `Contract left -> ${left} (removed A[${outIdx}]=${outVal})`,
            formula: `zeroes = ${zeroes} <= ${k}`,
            detail: `Removed A[${outIdx}]=${outVal} to restore flip budget constraint.`,
            decision: "contract",
          },
          metricsDelta: {
            elementReads: 1,
            windowContractions: 1,
            pointerAssignments: 1,
            pointerDistance: 1,
            constraintChecks: 1,
          },
        },
      })
    }

    const len = right - left + 1
    const improved = len > bestLength
    if (improved) {
      bestLength = len
      bestStart = left
    }

    yield context.record({
      type: "sw.window.updated",
      locationKey: "window.evaluate",
      metricDeltas: {
        comparisons: 1,
        ...(improved ? { bestUpdates: 1 } : {}),
      },
      payload: {
        phase: "EVALUATING",
        activeRange: { start: left, endExclusive: right + 1 },
        bestRange: { start: bestStart, endExclusive: bestStart + bestLength },
        zeroCount: zeroes,
        windowValid: true,
        invariant: buildSlidingWindowInvariant({
          mode: "maximum-consecutive-ones",
          start: left,
          endExclusive: right + 1,
          detail: `Window [${left}, ${right + 1}) has ${zeroes} <= ${k} zeroes.`,
        }),
        detail: {
          title: improved
            ? `New best length = ${bestLength} at [${left}, ${right + 1})`
            : `Valid window [${left}, ${right + 1}) length = ${len}`,
          formula: `length = ${len}, bestLength = ${bestLength}`,
          detail: improved
            ? `Updated earliest maximum window to [${left}, ${right + 1}).`
            : `Best remains ${bestLength} at [${bestStart}, ${bestStart + bestLength}).`,
          decision: improved ? "update-best" : "retain-best",
        },
        metricsDelta: {
          evaluatedWindows: 1,
          bestComparisons: 1,
          bestUpdates: improved ? 1 : 0,
        },
      },
    })
  }

  const res = emptySwResult("maximum-consecutive-ones", "canonical")
  res.found = true
  res.bestRange = { start: bestStart, endExclusive: bestStart + bestLength }
  res.bestNumericValue = bestLength
  res.formula = `length = ${bestLength} at [${bestStart}, ${bestStart + bestLength})`
  res.summary = `Maximum consecutive ones with <= ${k} flips: length ${bestLength} at [${bestStart}, ${bestStart + bestLength}).`

  yield* emitSlidingWindowResult({
    context,
    locationKey: "window.evaluate",
    result: res,
    detail: {
      title: "Maximum consecutive ones complete",
      formula: res.formula,
      detail: res.summary,
      decision: "completed",
    },
  })
}

export function* executeMinimumSubarraySum(
  parsed: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = parsed.values
  const n = a.length
  const target = parsed.targetSum

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: "canonical",
    symbols: [],
    patternSymbols: [],
    locationKey: "window.initialize",
    detail: {
      title: `Initialize Minimum-Size Subarray Sum (target >= ${target})`,
      formula: `n = ${n}, target = ${target} (non-negative)`,
      detail: "Expand right until sum >= target, then contract left greedily while recording shortest valid windows.",
      decision: "init",
    },
  })

  let left = 0
  let sum = 0
  let bestLength: number | null = null
  let bestStart = -1

  for (let right = 0; right < n; right++) {
    const val = a[right]!
    sum += val

    yield context.record({
      type: "sw.window.updated",
      locationKey: "window.expand",
      metricDeltas: { reads: 1, additions: 1, comparisons: 1 },
      payload: {
        phase: "EXPANDING",
        activeRange: { start: left, endExclusive: right + 1 },
        bestRange:
          bestLength !== null
            ? { start: bestStart, endExclusive: bestStart + bestLength }
            : null,
        incomingIndex: right,
        outgoingIndex: null,
        currentSum: sum,
        windowValid: sum >= target,
        detail: {
          title: `Expand right -> ${right} (+${val})`,
          formula: `sum = ${sum} ${sum >= target ? ">=" : "<"} ${target}`,
          detail:
            sum >= target
              ? `Reached threshold sum ${sum} >= ${target}; begin shrinking from left.`
              : `Sum ${sum} < ${target}; continue expanding.`,
          decision: sum >= target ? "valid-shrink" : "expand",
        },
        metricsDelta: {
          elementReads: 1,
          additions: 1,
          windowExpansions: 1,
          constraintChecks: 1,
        },
      },
    })

    while (left <= right && sum >= target) {
      const len = right - left + 1
      const improved = bestLength === null || len < bestLength
      if (improved) {
        bestLength = len
        bestStart = left
      }

      const outIdx = left
      const outVal = a[outIdx]!
      sum -= outVal
      left += 1

      yield context.record({
        type: "sw.window.updated",
        locationKey: "window.contract",
        metricDeltas: {
          reads: 1,
          subtractions: 1,
          comparisons: 2,
          ...(improved ? { bestUpdates: 1 } : {}),
        },
        payload: {
          phase: "CONTRACTING",
          activeRange: { start: left, endExclusive: right + 1 },
          bestRange:
            bestLength !== null
              ? { start: bestStart, endExclusive: bestStart + bestLength }
              : null,
          incomingIndex: null,
          outgoingIndex: outIdx,
          currentSum: sum,
          windowValid: sum >= target,
          invariant: buildSlidingWindowInvariant({
            mode: "minimum-subarray-sum",
            start: outIdx,
            endExclusive: right + 1,
            detail: `Evaluated valid candidate [${outIdx}, ${right + 1}) (len=${len}) before removing non-negative A[${outIdx}]=${outVal}.`,
          }),
          detail: {
            title: improved
              ? `Recorded shortest [${outIdx}, ${right + 1}) len=${len}; shrink to ${left}`
              : `Checked [${outIdx}, ${right + 1}) len=${len}; shrink to ${left}`,
            formula: `bestLen = ${bestLength}, nextSum = ${sum}`,
            detail: `Subtracted A[${outIdx}]=${outVal}; advanced left boundary to ${left}.`,
            decision: improved ? "update-best-contract" : "contract",
          },
          metricsDelta: {
            elementReads: 1,
            subtractions: 1,
            windowContractions: 1,
            evaluatedWindows: 1,
            bestComparisons: 1,
            bestUpdates: improved ? 1 : 0,
            pointerAssignments: 1,
            pointerDistance: 1,
            constraintChecks: 1,
          },
        },
      })
    }
  }

  const res = emptySwResult("minimum-subarray-sum", "canonical")
  if (bestLength !== null && bestStart >= 0) {
    res.found = true
    res.bestRange = { start: bestStart, endExclusive: bestStart + bestLength }
    res.bestNumericValue = bestLength
    res.formula = `minLength = ${bestLength} at [${bestStart}, ${bestStart + bestLength})`
    res.summary = `Shortest contiguous subarray with sum >= ${target}: length ${bestLength} (${a.slice(bestStart, bestStart + bestLength).join(", ")}) at [${bestStart}, ${bestStart + bestLength}).`
  } else {
    res.found = false
    res.bestRange = null
    res.bestNumericValue = null
    res.formula = `null (no subarray sum >= ${target})`
    res.summary = `No contiguous subarray achieves sum >= ${target}.`
  }

  yield* emitSlidingWindowResult({
    context,
    locationKey: "window.evaluate",
    result: res,
    detail: {
      title: res.found ? "Minimum subarray sum found" : "No qualifying subarray",
      formula: res.formula,
      detail: res.summary,
      decision: "completed",
    },
  })
}
