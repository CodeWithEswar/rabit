import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { LinearSubarrayResult } from "../../../structures/arrays/kadane-state"
import { applySubarrayPolicy, makeLinearResult } from "./range-reconstruction"
import type { KadaneInput } from "./schema"

export function* executePrefixMinimumKadane(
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
      variant: "prefix-minimum",
      subarrayPolicy: parsed.subarrayPolicy,
      values: a,
      detail: {
        title: "Initialize Prefix-Minimum Subarray Solver",
        formula: "bestEndingAt(j) = P[j] - min_{0 <= i < j} P[i]",
        detail: `Tracks P[j] and evaluates P[j] - minimumPrefix BEFORE inserting P[j] to guarantee nonemptiness.`,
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
          : "Empty input returns null.",
        detail: {
          title: result ? "Empty subarray [0, 0)" : "Empty input -> null",
          formula: result ? "sum = 0" : "null",
          detail: "Completed prefix-minimum pass on empty input.",
          decision: "completed",
        },
        metricsDelta: policyCompared ? { policyComparisons: 1 } : {},
      },
    })
    return
  }

  let prefix = 0
  let minimumPrefix = 0
  let minimumIndex = 0
  let best: LinearSubarrayResult | null = null

  for (let j = 1; j <= n; j++) {
    const val = a[j - 1]!
    prefix += val
    const candidateSum = prefix - minimumPrefix

    const improved = best === null || candidateSum > best.sum
    if (improved) {
      best = makeLinearResult(candidateSum, minimumIndex, j)
    }

    const updatedMin = prefix < minimumPrefix
    if (updatedMin) {
      minimumPrefix = prefix
      minimumIndex = j
    }

    yield context.record({
      type: "kadane.step",
      locationKey: "kadane.calculate-extension",
      metricDeltas: {
        reads: 1,
        additions: 1,
        subtractions: 1,
        comparisons: best === null ? 1 : 2,
        globalBestComparisons: 1,
        prefixUpdates: 1,
        ...(updatedMin ? { minimumPrefixUpdates: 1 } : {}),
        ...(improved ? { bestUpdates: 1 } : {}),
      },
      payload: {
        phase: "PREFIX_MINIMUM",
        activeIndex: j - 1,
        currentSum: candidateSum,
        currentRange: { start: updatedMin ? j : minimumIndex, endExclusive: j },
        bestSum: best!.sum,
        bestRange: { start: best!.start, endExclusive: best!.endExclusive },
        restartCandidate: val,
        extendCandidate: candidateSum,
        decision: improved ? "extend" : "restart",
        prefixMinState: {
          prefixSum: prefix,
          minimumPrefix,
          minimumIndex,
          boundaryJ: j,
          candidateSum,
        },
        detail: {
          title: `Boundary j = ${j}: P[${j}] = ${prefix}, candidate = ${candidateSum}`,
          formula: `P[${j}] - P[${best?.start ?? minimumIndex}] = ${candidateSum}`,
          detail: `${updatedMin ? `New minimum prefix ${minimumPrefix} at boundary ${minimumIndex}.` : `Kept minimum prefix ${minimumPrefix} at boundary ${minimumIndex}.`}`,
          decision: updatedMin ? "update-min-prefix" : "keep-min-prefix",
        },
        metricsDelta: {
          elementReads: 1,
          additions: 1,
          subtractions: 1,
          globalBestComparisons: 1,
          prefixUpdates: 1,
          ...(updatedMin ? { minimumPrefixUpdates: 1 } : {}),
          ...(improved ? { bestUpdates: 1 } : {}),
        },
      },
    })
  }

  const { result: finalResult, policyCompared } = applySubarrayPolicy(
    "maximum",
    parsed.subarrayPolicy,
    best,
  )

  yield context.record({
    type: "kadane.result",
    locationKey: "kadane.return",
    metricDeltas: {},
    payload: {
      linearResult: finalResult,
      circularResult: null,
      summary: finalResult
        ? `Prefix-minimum max subarray sum = ${finalResult.sum} at [${finalResult.start}, ${finalResult.endExclusive}).`
        : "No valid subarray found.",
      detail: {
        title: finalResult
          ? `Prefix-Minimum Max = ${finalResult.sum} at [${finalResult.start}, ${finalResult.endExclusive})`
          : "Completed",
        formula: finalResult ? `P[${finalResult.endExclusive}] - P[${finalResult.start}] = ${finalResult.sum}` : "null",
        detail: `Prefix-minimum and Kadane agree in Θ(n) time and Θ(1) workspace.`,
        decision: "completed",
      },
      metricsDelta: policyCompared ? { policyComparisons: 1 } : {},
    },
  })
}
