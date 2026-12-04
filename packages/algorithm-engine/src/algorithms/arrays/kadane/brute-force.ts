import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { LinearSubarrayResult } from "../../../structures/arrays/kadane-state"
import {
  applySubarrayPolicy,
  isLinearCandidateBetter,
  makeLinearResult,
} from "./range-reconstruction"
import type { KadaneInput } from "./schema"

export function* executeBruteForceKadane(
  parsed: KadaneInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = parsed.values
  const n = a.length
  const isCubic = parsed.variant === "cubic-brute-force"

  yield context.record({
    type: "kadane.initialized",
    locationKey: "kadane.initialize",
    metricDeltas: {},
    payload: {
      mode: parsed.mode,
      variant: parsed.variant,
      subarrayPolicy: parsed.subarrayPolicy,
      values: a,
      detail: {
        title: isCubic
          ? "Initialize Cubic Brute Force Reference"
          : "Initialize Quadratic Enumeration Reference",
        formula: isCubic
          ? "n(n+1)/2 candidates · n(n+1)(n+2)/6 reads/adds"
          : "n(n+1)/2 candidates · n(n+1)/2 reads/adds",
        detail: `Evaluating all nonempty subarrays on n = ${n} for exact cost comparison.`,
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
          detail: "Completed brute-force baseline on empty input.",
          decision: "completed",
        },
        metricsDelta: policyCompared ? { policyComparisons: 1 } : {},
      },
    })
    return
  }

  let best: LinearSubarrayResult | null = null

  if (isCubic) {
    for (let start = 0; start < n; start++) {
      for (let end = start; end < n; end++) {
        let sum = 0
        let reads = 0
        let adds = 0
        for (let i = start; i <= end; i++) {
          sum += a[i]!
          reads += 1
          adds += 1
        }
        const cand = makeLinearResult(sum, start, end + 1)
        const improved = best === null || isLinearCandidateBetter("maximum", cand, best)
        if (improved) best = cand

        yield context.record({
          type: "kadane.step",
          locationKey: "kadane.compare-best",
          metricDeltas: {
            reads,
            additions: adds,
            comparisons: best === null ? 0 : 1,
            globalBestComparisons: 1,
            ...(improved ? { bestUpdates: 1 } : {}),
          },
          payload: {
            phase: "BRUTE_FORCE",
            activeIndex: end,
            currentSum: sum,
            currentRange: { start, endExclusive: end + 1 },
            bestSum: best!.sum,
            bestRange: { start: best!.start, endExclusive: best!.endExclusive },
            detail: {
              title: `Cubic candidate [${start}, ${end + 1}) = ${sum}`,
              formula: `len=${end - start + 1}, reads+=${reads}`,
              detail: improved
                ? `Updated incumbent best to [${best!.start}, ${best!.endExclusive}) = ${best!.sum}.`
                : `Kept incumbent best [${best!.start}, ${best!.endExclusive}) = ${best!.sum}.`,
              decision: improved ? "update-best" : "reject",
            },
            metricsDelta: {
              elementReads: reads,
              additions: adds,
              globalBestComparisons: 1,
              candidatesEvaluated: 1,
              ...(improved ? { bestUpdates: 1 } : {}),
            },
          },
        })
      }
    }
  } else {
    for (let start = 0; start < n; start++) {
      let sum = 0
      for (let end = start; end < n; end++) {
        sum += a[end]!
        const cand = makeLinearResult(sum, start, end + 1)
        const improved = best === null || isLinearCandidateBetter("maximum", cand, best)
        if (improved) best = cand

        yield context.record({
          type: "kadane.step",
          locationKey: "kadane.compare-best",
          metricDeltas: {
            reads: 1,
            additions: 1,
            comparisons: 1,
            globalBestComparisons: 1,
            ...(improved ? { bestUpdates: 1 } : {}),
          },
          payload: {
            phase: "BRUTE_FORCE",
            activeIndex: end,
            currentSum: sum,
            currentRange: { start, endExclusive: end + 1 },
            bestSum: best!.sum,
            bestRange: { start: best!.start, endExclusive: best!.endExclusive },
            detail: {
              title: `Quadratic candidate [${start}, ${end + 1}) = ${sum}`,
              formula: `sum += A[${end}] -> ${sum}`,
              detail: improved
                ? `Updated incumbent best to [${best!.start}, ${best!.endExclusive}) = ${best!.sum}.`
                : `Kept incumbent best [${best!.start}, ${best!.endExclusive}) = ${best!.sum}.`,
              decision: improved ? "update-best" : "reject",
            },
            metricsDelta: {
              elementReads: 1,
              additions: 1,
              globalBestComparisons: 1,
              candidatesEvaluated: 1,
              ...(improved ? { bestUpdates: 1 } : {}),
            },
          },
        })
      }
    }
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
        ? `${isCubic ? "Cubic" : "Quadratic"} enumeration max = ${finalResult.sum} at [${finalResult.start}, ${finalResult.endExclusive}).`
        : "No valid subarray found.",
      detail: {
        title: finalResult
          ? `Baseline Max = ${finalResult.sum} at [${finalResult.start}, ${finalResult.endExclusive})`
          : "Completed",
        formula: finalResult ? `sum = ${finalResult.sum}` : "null",
        detail: `Enumerated all ${(n * (n + 1)) / 2} candidates cleanly.`,
        decision: "completed",
      },
      metricsDelta: policyCompared ? { policyComparisons: 1 } : {},
    },
  })
}
