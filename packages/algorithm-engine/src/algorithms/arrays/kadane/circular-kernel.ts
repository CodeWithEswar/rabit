import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { CircularSubarrayResult } from "../../../structures/arrays/kadane-state"
import { evaluateObjectiveTransition, isObjectiveStrictlyBetter } from "./objective-transition"
import {
  buildNonWrappingCircularResult,
  makeLinearResult,
  reconstructCircularComplement,
} from "./range-reconstruction"
import type { KadaneInput } from "./schema"

/**
 * Fused single-traversal circular Kadane kernel:
 * tracks totalSum, linear maximum, and linear minimum in one loop.
 */
export function* executeCircularKadane(
  parsed: KadaneInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = parsed.values
  const n = a.length

  yield context.record({
    type: "kadane.initialized",
    locationKey: "circular.update-total",
    metricDeltas: {},
    payload: {
      mode: parsed.mode,
      variant: parsed.variant,
      subarrayPolicy: "nonempty",
      values: a,
      detail: {
        title: "Initialize Circular Maximum Subarray (fused single pass)",
        formula: "CircularMax = max(M, T - m) when length(m) < n",
        detail: `Staged ${n} circular positions to fuse total sum, linear max M, and excluded min m.`,
        decision: "initialize",
      },
    },
  })

  if (n === 0) {
    yield context.record({
      type: "kadane.result",
      locationKey: "circular.select-result",
      metricDeltas: {},
      payload: {
        linearResult: null,
        circularResult: null,
        summary: "Empty circular input has no valid nonempty subarray (returns null).",
        detail: {
          title: "Empty input -> null",
          formula: "result = null",
          detail: "Circular mode requires nonempty subarray semantics.",
          decision: "completed",
        },
      },
    })
    return
  }

  let totalSum = a[0]!
  let maxCurrent = a[0]!
  let maxCurrentStart = 0
  let maxBest = a[0]!
  let maxBestStart = 0
  let maxBestEnd = 1

  let minCurrent = a[0]!
  let minCurrentStart = 0
  let minBest = a[0]!
  let minBestStart = 0
  let minBestEnd = 1

  yield context.record({
    type: "kadane.step",
    locationKey: "circular.update-total",
    metricDeltas: {
      reads: 1,
    },
    payload: {
      phase: "INITIALIZATION",
      activeIndex: 0,
      dependencyIndex: null,
      currentSum: maxCurrent,
      currentRange: { start: 0, endExclusive: 1 },
      bestSum: maxBest,
      bestRange: { start: 0, endExclusive: 1 },
      restartCandidate: a[0]!,
      extendCandidate: null,
      decision: "initialize",
      historyPoint: {
        index: 0,
        value: a[0]!,
        currentSum: maxCurrent,
        bestSum: maxBest,
        decision: "initialize",
      },
      circularState: {
        totalSum,
        linearMaxSum: maxBest,
        linearMaxCurrentSum: maxCurrent,
        linearMaxCurrentRange: { start: 0, endExclusive: 1 },
        linearMaxRange: { start: 0, endExclusive: 1 },
        linearMinSum: minBest,
        linearMinCurrentSum: minCurrent,
        linearMinCurrentRange: { start: 0, endExclusive: 1 },
        linearMinRange: { start: 0, endExclusive: 1 },
        complementSum: null,
        complementRejected: false,
        complementSegments: [],
        excludedRange: { start: 0, endExclusive: 1 },
        wraps: false,
      },
      detail: {
        title: `Initialize fused circular accumulators at A[0] = ${a[0]!}`,
        formula: `total = M = m = ${a[0]!}`,
        detail: `Every accumulator starts from A[0] so all-negative inputs never leak zero.`,
        decision: "initialize",
      },
      metricsDelta: {
        elementReads: 1,
      },
    },
  })

  for (let i = 1; i < n; i++) {
    const val = a[i]!
    totalSum += val

    const maxT = evaluateObjectiveTransition("maximum", val, maxCurrent, maxCurrentStart, i)
    maxCurrent = maxT.nextCurrent
    maxCurrentStart = maxT.nextStart
    const maxImproved = isObjectiveStrictlyBetter("maximum", maxCurrent, maxBest)
    if (maxImproved) {
      maxBest = maxCurrent
      maxBestStart = maxCurrentStart
      maxBestEnd = i + 1
    }

    const minT = evaluateObjectiveTransition("minimum", val, minCurrent, minCurrentStart, i)
    minCurrent = minT.nextCurrent
    minCurrentStart = minT.nextStart
    const minImproved = isObjectiveStrictlyBetter("minimum", minCurrent, minBest)
    if (minImproved) {
      minBest = minCurrent
      minBestStart = minCurrentStart
      minBestEnd = i + 1
    }

    yield context.record({
      type: "kadane.step",
      locationKey: "circular.maximum-transition",
      metricDeltas: {
        reads: 1,
        additions: 3,
        comparisons: 4,
        transitionComparisons: 2,
        globalBestComparisons: 2,
        ...(maxImproved ? { bestUpdates: 1 } : {}),
        ...(maxT.decision === "restart" ? { restartDecisions: 1 } : { extensionDecisions: 1 }),
      },
      payload: {
        phase: "TRANSITION",
        activeIndex: i,
        dependencyIndex: i - 1,
        currentSum: maxCurrent,
        currentRange: { start: maxCurrentStart, endExclusive: i + 1 },
        bestSum: maxBest,
        bestRange: { start: maxBestStart, endExclusive: maxBestEnd },
        restartCandidate: maxT.restartCandidate,
        extendCandidate: maxT.extendCandidate,
        decision: maxT.decision,
        historyPoint: {
          index: i,
          value: val,
          currentSum: maxCurrent,
          bestSum: maxBest,
          decision: maxT.decision,
        },
        circularState: {
          totalSum,
          linearMaxSum: maxBest,
          linearMaxCurrentSum: maxCurrent,
          linearMaxCurrentRange: { start: maxCurrentStart, endExclusive: i + 1 },
          linearMaxRange: { start: maxBestStart, endExclusive: maxBestEnd },
          linearMinSum: minBest,
          linearMinCurrentSum: minCurrent,
          linearMinCurrentRange: { start: minCurrentStart, endExclusive: i + 1 },
          linearMinRange: { start: minBestStart, endExclusive: minBestEnd },
          complementSum: null,
          complementRejected: false,
          complementSegments: [],
          excludedRange: { start: minBestStart, endExclusive: minBestEnd },
          wraps: false,
        },
        detail: {
          title: `Fused pass index ${i} (A[${i}] = ${val})`,
          formula: `total=${totalSum}, curMax=${maxCurrent}, bestMax=${maxBest}, bestMin=${minBest}`,
          detail: `Max ${maxT.decision} (${maxCurrent}); Min ${minT.decision} (${minCurrent}).`,
          decision: maxT.decision,
          reason: maxT.reason,
        },
        metricsDelta: {
          elementReads: 1,
          additions: 3,
          transitionComparisons: 2,
          globalBestComparisons: 2,
          ...(maxImproved ? { bestUpdates: 1 } : {}),
          ...(maxT.decision === "restart" ? { restartDecisions: 1 } : { extensionDecisions: 1 }),
        },
      },
    })
  }

  const excludedLen = minBestEnd - minBestStart
  const complementEmpty = excludedLen === n
  const linearMax = makeLinearResult(maxBest, maxBestStart, maxBestEnd)
  const excludedRange = { start: minBestStart, endExclusive: minBestEnd }

  let circularResult: CircularSubarrayResult
  let complementSum: number | null = null
  let selectedDetail: { title: string; formula: string; detail: string; decision: string }

  if (complementEmpty) {
    circularResult = buildNonWrappingCircularResult(linearMax, excludedRange)
    selectedDetail = {
      title: `Empty complement rejected -> linear max ${linearMax.sum}`,
      formula: `excluded [${minBestStart}, ${minBestEnd}) spans all n=${n} elements`,
      detail: `Complement has length 0 (invalid nonempty result), so linear maximum ${linearMax.sum} at [${linearMax.start}, ${linearMax.endExclusive}) wins.`,
      decision: "select-linear",
    }

    yield context.record({
      type: "kadane.step",
      locationKey: "circular.validate-complement",
      metricDeltas: {
        circularEligibilityChecks: 1,
      },
      payload: {
        phase: "CIRCULAR_CANDIDATES",
        bestSum: circularResult.sum,
        bestRange: { start: linearMax.start, endExclusive: linearMax.endExclusive },
        circularState: {
          totalSum,
          linearMaxSum: maxBest,
          linearMaxCurrentSum: maxCurrent,
          linearMaxCurrentRange: { start: maxCurrentStart, endExclusive: n },
          linearMaxRange: { start: maxBestStart, endExclusive: maxBestEnd },
          linearMinSum: minBest,
          linearMinCurrentSum: minCurrent,
          linearMinCurrentRange: { start: minCurrentStart, endExclusive: n },
          linearMinRange: excludedRange,
          complementSum: null,
          complementRejected: true,
          complementSegments: [...circularResult.segments],
          excludedRange,
          wraps: false,
        },
        detail: selectedDetail,
        metricsDelta: {
          circularEligibilityChecks: 1,
        },
      },
    })
  } else {
    complementSum = totalSum - minBest
    const complementWins = complementSum > maxBest
    const recon = reconstructCircularComplement(n, minBestStart, minBestEnd)

    circularResult = complementWins
      ? {
          sum: complementSum,
          start: recon.start,
          length: recon.length,
          wraps: recon.wraps,
          segments: recon.segments,
          excludedRange,
        }
      : buildNonWrappingCircularResult(linearMax, excludedRange)

    selectedDetail = complementWins
      ? {
          title: `Select complement sum ${complementSum} (> linear ${maxBest})`,
          formula: `T - m = ${totalSum} - (${minBest}) = ${complementSum}`,
          detail: `Complement segments ${circularResult.segments.map((s) => `[${s.start}, ${s.endExclusive})`).join(" -> ")} outperform linear maximum ${maxBest}.`,
          decision: "select-complement",
        }
      : {
          title: `Select linear maximum ${maxBest} (>= complement ${complementSum})`,
          formula: `linear ${maxBest} >= T - m (${complementSum})`,
          detail: `Linear maximum ${maxBest} at [${linearMax.start}, ${linearMax.endExclusive}) wins under tie/dominance policy.`,
          decision: "select-linear",
        }

    yield context.record({
      type: "kadane.step",
      locationKey: "circular.select-result",
      metricDeltas: {
        circularEligibilityChecks: 1,
        subtractions: 1,
        comparisons: 1,
        finalCandidateComparisons: 1,
      },
      payload: {
        phase: "CIRCULAR_CANDIDATES",
        bestSum: circularResult.sum,
        bestRange: circularResult.segments[0] ?? null,
        circularState: {
          totalSum,
          linearMaxSum: maxBest,
          linearMaxCurrentSum: maxCurrent,
          linearMaxCurrentRange: { start: maxCurrentStart, endExclusive: n },
          linearMaxRange: { start: maxBestStart, endExclusive: maxBestEnd },
          linearMinSum: minBest,
          linearMinCurrentSum: minCurrent,
          linearMinCurrentRange: { start: minCurrentStart, endExclusive: n },
          linearMinRange: excludedRange,
          complementSum,
          complementRejected: false,
          complementSegments: circularResult.segments.map((s) => ({ ...s })),
          excludedRange,
          wraps: circularResult.wraps,
        },
        detail: selectedDetail,
        metricsDelta: {
          circularEligibilityChecks: 1,
          subtractions: 1,
          finalCandidateComparisons: 1,
        },
      },
    })
  }

  yield context.record({
    type: "kadane.result",
    locationKey: "circular.select-result",
    metricDeltas: {},
    payload: {
      linearResult: null,
      circularResult,
      summary: `Circular max sum = ${circularResult.sum}, start = ${circularResult.start}, length = ${circularResult.length}, wraps = ${circularResult.wraps}, segments = ${circularResult.segments.map((s) => `[${s.start}, ${s.endExclusive})`).join(", ")}.`,
      detail: {
        title: `Circular maximum = ${circularResult.sum}${circularResult.wraps ? " (wraps)" : " (nonwrapping)"}`,
        formula: circularResult.segments
          .map((s) => `[${s.start}, ${s.endExclusive})`)
          .join(" -> "),
        detail: selectedDetail.detail,
        decision: "completed",
      },
    },
  })
}
