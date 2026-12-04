import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  buildSlidingWindowInvariant,
  emitSlidingWindowInit,
  emitSlidingWindowResult,
  emptySwResult,
} from "./helpers"
import type { SlidingWindowInput } from "./schema"

export function* executeFixedAggregateWindow(
  parsed: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = parsed.values
  const n = a.length
  const k = parsed.windowSize
  const isMin = parsed.mode === "minimum-fixed-sum"
  const isAvg = parsed.mode === "maximum-average"

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: "canonical",
    symbols: [],
    patternSymbols: [],
    locationKey: "window.initialize",
    detail: {
      title: isMin
        ? `Initialize Minimum Fixed Sum (k=${k})`
        : isAvg
          ? `Initialize Maximum Average (k=${k})`
          : `Initialize Maximum Fixed Sum (k=${k})`,
      formula: `n = ${n}, k = ${k}, windows = ${n - k + 1}`,
      detail: `Prepare initial half-open window [0, ${k}) and O(1) rolling sum accumulator.`,
      decision: "init",
    },
  })

  let sum = 0
  for (let i = 0; i < k; i++) {
    const val = a[i]!
    sum += val
    yield context.record({
      type: "sw.window.updated",
      locationKey: "sum.initialize",
      metricDeltas: {
        reads: 1,
        additions: 1,
      },
      payload: {
        phase: "BUILDING_WINDOW",
        activeRange: { start: 0, endExclusive: i + 1 },
        incomingIndex: i,
        outgoingIndex: null,
        windowValid: i + 1 === k,
        currentSum: sum,
        bestSum: i + 1 === k ? sum : null,
        currentAverage: isAvg ? sum / (i + 1) : null,
        bestAverage: isAvg && i + 1 === k ? sum / k : null,
        bestRange: i + 1 === k ? { start: 0, endExclusive: k } : null,
        windowSumAppend: i + 1 === k ? sum : undefined,
        outputAppend:
          i + 1 === k ? (isAvg ? sum / k : sum) : undefined,
        invariant: buildSlidingWindowInvariant({
          mode: parsed.mode,
          start: 0,
          endExclusive: i + 1,
          detail:
            i + 1 === k
              ? `Initial complete window [0, ${k}) initialized with sum = ${sum}.`
              : `Accumulating initial window prefix [0, ${i + 1}).`,
        }),
        detail: {
          title: `Accumulate initial element A[${i}] = ${val}`,
          formula: `sum = ${sum}`,
          detail:
            i + 1 === k
              ? `Initial window [0, ${k}) completed with sum = ${sum}.`
              : `Added A[${i}] (${val}) to initial window.`,
          decision: i + 1 === k ? "initial-window-ready" : "build-prefix",
          transitioning: i + 1 < k,
        },
        metricsDelta: {
          elementReads: 1,
          additions: 1,
          ...(i + 1 === k
            ? { evaluatedWindows: 1, bestUpdates: 1, outputWrites: 1 }
            : {}),
        },
      },
    })
  }

  let best = sum
  let bestStart = 0
  const windowSums: number[] = [sum]

  for (let right = k; right < n; right++) {
    const outgoingIdx = right - k
    const outgoingVal = a[outgoingIdx]!
    const incomingVal = a[right]!
    const prevSum = sum
    const nextSum = prevSum - outgoingVal + incomingVal
    const nextStart = right - k + 1
    const nextEnd = right + 1

    const improved = isMin ? nextSum < best : nextSum > best
    if (improved) {
      best = nextSum
      bestStart = nextStart
    }
    sum = nextSum
    windowSums.push(sum)

    yield context.record({
      type: "sw.window.updated",
      locationKey: "sum.add",
      metricDeltas: {
        reads: 2,
        subtractions: 1,
        additions: 1,
        comparisons: 1,
        outputWrites: 1,
        ...(improved ? { bestUpdates: 1 } : {}),
      },
      payload: {
        phase: "SLIDING",
        activeRange: { start: nextStart, endExclusive: nextEnd },
        bestRange: { start: bestStart, endExclusive: bestStart + k },
        incomingIndex: right,
        outgoingIndex: outgoingIdx,
        windowValid: true,
        currentSum: sum,
        bestSum: best,
        currentAverage: isAvg ? sum / k : null,
        bestAverage: isAvg ? best / k : null,
        windowSumAppend: sum,
        outputAppend: isAvg ? sum / k : sum,
        invariant: buildSlidingWindowInvariant({
          mode: parsed.mode,
          start: nextStart,
          endExclusive: nextEnd,
          detail: `Rolling sum ${prevSum} - ${outgoingVal} + ${incomingVal} = ${sum} matches [${nextStart}, ${nextEnd}).`,
        }),
        detail: {
          title: `Slide to [${nextStart}, ${nextEnd})`,
          formula: `${prevSum} - ${outgoingVal} + ${incomingVal} = ${sum}`,
          detail: improved
            ? `Outgoing A[${outgoingIdx}]=${outgoingVal}, Incoming A[${right}]=${incomingVal}. New ${isMin ? "minimum" : "maximum"} ${sum} at [${nextStart}, ${nextEnd}).`
            : `Outgoing A[${outgoingIdx}]=${outgoingVal}, Incoming A[${right}]=${incomingVal}. Best remains ${best} at [${bestStart}, ${bestStart + k}).`,
          decision: improved ? "update-best" : "retain-best",
        },
        metricsDelta: {
          elementReads: 2,
          subtractions: 1,
          additions: 1,
          completeSlides: 1,
          evaluatedWindows: 1,
          bestComparisons: 1,
          bestUpdates: improved ? 1 : 0,
          outputWrites: 1,
          windowExpansions: 1,
          windowContractions: 1,
        },
      },
    })
  }

  let finalDivisions = 0
  let finalValue = best
  if (isAvg) {
    finalValue = best / k
    finalDivisions = 1
  }

  const result = emptySwResult(parsed.mode, "canonical")
  result.found = true
  result.bestRange = { start: bestStart, endExclusive: bestStart + k }
  result.bestNumericValue = finalValue
  result.windowSums = windowSums
  result.outputValues = isAvg ? windowSums.map((s) => s / k) : [...windowSums]
  result.formula = isAvg
    ? `maxAvg = ${best} / ${k} = ${finalValue} at [${bestStart}, ${bestStart + k})`
    : `${isMin ? "minSum" : "maxSum"} = ${best} at [${bestStart}, ${bestStart + k})`
  result.summary = isAvg
    ? `Maximum average ${finalValue} (${best}/${k}) over range [${bestStart}, ${bestStart + k}).`
    : `${isMin ? "Minimum" : "Maximum"} fixed sum = ${best} over subarray [${a.slice(bestStart, bestStart + k).join(", ")}] at [${bestStart}, ${bestStart + k}).`

  if (finalDivisions > 0) {
    yield context.record({
      type: "sw.window.updated",
      locationKey: "window.evaluate",
      metricDeltas: { divisions: 1 },
      payload: {
        phase: "EVALUATING",
        activeRange: { start: bestStart, endExclusive: bestStart + k },
        bestRange: { start: bestStart, endExclusive: bestStart + k },
        currentSum: best,
        bestSum: best,
        currentAverage: finalValue,
        bestAverage: finalValue,
        detail: {
          title: "Divide optimal sum by k",
          formula: `${best} / ${k} = ${finalValue}`,
          detail: "Performed single final division after maximizing integer rolling sums.",
          decision: "compute-average",
        },
        metricsDelta: { divisions: 1 },
      },
    })
  }

  yield* emitSlidingWindowResult({
    context,
    locationKey: "window.evaluate",
    result,
    detail: {
      title: isMin
        ? "Minimum fixed sum complete"
        : isAvg
          ? "Maximum average complete"
          : "Maximum fixed sum complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}
