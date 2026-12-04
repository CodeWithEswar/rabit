import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { verifyPrefixSubarrayInvariant } from "./invariants"
import {
  evaluateObjectiveTransition,
  isObjectiveStrictlyBetter,
  type KadaneObjective,
} from "./objective-transition"
import { applySubarrayPolicy, makeLinearResult } from "./range-reconstruction"
import type { KadaneInput } from "./schema"

export function* executeLinearKadane(
  parsed: KadaneInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const objective: KadaneObjective =
    parsed.mode === "minimum-subarray" ? "minimum" : "maximum"
  const a = parsed.values
  const n = a.length
  const isDpTable = parsed.variant === "dp-table"
  const cmpSymbol = objective === "maximum" ? ">" : "<"
  const optLabel = objective === "maximum" ? "max" : "min"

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
        title: `Initialize ${objective} subarray (${parsed.variant})`,
        formula:
          objective === "maximum"
            ? "dp[i] = max(A[i], dp[i - 1] + A[i])"
            : "dpMin[i] = min(A[i], dpMin[i - 1] + A[i])",
        detail: `Staged ${n} elements under "${parsed.subarrayPolicy}" policy.`,
        decision: "initialize",
      },
    },
  })

  if (n === 0) {
    const { result, policyCompared } = applySubarrayPolicy(
      objective,
      parsed.subarrayPolicy,
      null,
    )
    yield context.record({
      type: "kadane.result",
      locationKey: "kadane.return",
      metricDeltas: policyCompared ? { policyUpdates: 1 } as never : {},
      payload: {
        linearResult: result,
        circularResult: null,
        summary: result
          ? `Empty input under allow-empty policy returns sum = 0 at [0, 0).`
          : `Empty input under nonempty policy returns null without reading A[0].`,
        detail: {
          title: result ? "Empty subarray [0, 0) selected" : "Empty input -> null",
          formula: result ? "sum = 0, range = [0, 0)" : "result = null",
          detail: result
            ? "Allow-empty policy permits [0, 0) with sum 0."
            : "Nonempty subarray requires at least one element.",
          decision: "completed",
        },
      },
    })
    return
  }

  const dp: number[] | null = isDpTable ? new Array<number>(n) : null
  const starts: number[] | null = isDpTable ? new Array<number>(n) : null

  let current = a[0]!
  let currentStart = 0
  let best = current
  let bestStart = 0
  let bestEnd = 1

  if (dp && starts) {
    dp[0] = current
    starts[0] = 0
  }

  yield context.record({
    type: "kadane.step",
    locationKey: isDpTable ? "dp.write-value" : "kadane.initialize",
    metricDeltas: {
      reads: 1,
      accumulatorAssignments: 2,
      ...(isDpTable ? { dpWrites: 1, startTableWrites: 1 } : {}),
    },
    payload: {
      phase: isDpTable ? "DP_WRITE" : "INITIALIZATION",
      activeIndex: 0,
      dependencyIndex: null,
      currentSum: current,
      currentRange: { start: 0, endExclusive: 1 },
      bestSum: best,
      bestRange: { start: 0, endExclusive: 1 },
      restartCandidate: a[0]!,
      extendCandidate: null,
      decision: "initialize",
      historyPoint: {
        index: 0,
        value: a[0]!,
        currentSum: current,
        bestSum: best,
        decision: "initialize",
      },
      ...(isDpTable
        ? { dpWrite: { index: 0, dpValue: current, startIndex: 0 } }
        : {}),
      invariant: verifyPrefixSubarrayInvariant({
        values: a,
        processedEnd: 1,
        currentRange: { start: 0, endExclusive: 1 },
        currentSum: current,
        bestRange: { start: 0, endExclusive: 1 },
        bestSum: best,
      }),
      detail: {
        title: `Base case at index 0: A[0] = ${current}`,
        formula: isDpTable ? `dp[0] = ${current}, starts[0] = 0` : `current = best = ${current}`,
        detail: `Initialize running optimum with singleton [0, 1) (${current}) instead of 0.`,
        decision: "initialize",
        reason: `Only one nonempty subarray ends at index 0: [0, 1).`,
      },
      metricsDelta: {
        elementReads: 1,
        ...(isDpTable ? { dpWrites: 1, startTableWrites: 1 } : {}),
      },
    },
  })

  for (let i = 1; i < n; i++) {
    const value = a[i]!
    const prevCurrent = dp ? dp[i - 1]! : current
    const prevStart = starts ? starts[i - 1]! : currentStart
    const t = evaluateObjectiveTransition(objective, value, prevCurrent, prevStart, i)
    current = t.nextCurrent
    currentStart = t.nextStart

    if (dp && starts) {
      dp[i] = current
      starts[i] = currentStart
    }

    const improved = isObjectiveStrictlyBetter(objective, current, best)
    if (improved) {
      best = current
      bestStart = currentStart
      bestEnd = i + 1
    }

    yield context.record({
      type: "kadane.step",
      locationKey: isDpTable
        ? "dp.write-value"
        : t.decision === "restart"
          ? "kadane.restart"
          : "kadane.extend",
      metricDeltas: {
        reads: 1,
        additions: 1,
        comparisons: 2,
        transitionComparisons: 1,
        globalBestComparisons: 1,
        ...(t.decision === "restart"
          ? { restartDecisions: 1 }
          : { extensionDecisions: 1 }),
        ...(improved ? { bestUpdates: 1 } : {}),
        ...(isDpTable ? { dpWrites: 1, startTableWrites: 1 } : {}),
      },
      payload: {
        phase: isDpTable ? "DP_WRITE" : "TRANSITION",
        activeIndex: i,
        dependencyIndex: i - 1,
        currentSum: current,
        currentRange: { start: currentStart, endExclusive: i + 1 },
        bestSum: best,
        bestRange: { start: bestStart, endExclusive: bestEnd },
        restartCandidate: t.restartCandidate,
        extendCandidate: t.extendCandidate,
        decision: t.decision,
        historyPoint: {
          index: i,
          value,
          currentSum: current,
          bestSum: best,
          decision: t.decision,
        },
        ...(isDpTable
          ? { dpWrite: { index: i, dpValue: current, startIndex: currentStart } }
          : {}),
        invariant: verifyPrefixSubarrayInvariant({
          values: a,
          processedEnd: i + 1,
          currentRange: { start: currentStart, endExclusive: i + 1 },
          currentSum: current,
          bestRange: { start: bestStart, endExclusive: bestEnd },
          bestSum: best,
        }),
        detail: {
          title: `Index ${i} (A[${i}] = ${value}): ${t.decision === "restart" ? "Restart" : "Extend"}${improved ? " + new global best" : ""}`,
          formula: `${optLabel}(${t.restartCandidate}, ${prevCurrent} + ${value} = ${t.extendCandidate}) = ${current}`,
          detail: t.reason,
          decision: t.decision,
          reason: improved
            ? `New current (${current}) ${cmpSymbol} prior best, updating global optimum to [${bestStart}, ${bestEnd}).`
            : t.reason,
        },
        metricsDelta: {
          elementReads: 1,
          additions: 1,
          transitionComparisons: 1,
          globalBestComparisons: 1,
          ...(t.decision === "restart"
            ? { restartDecisions: 1 }
            : { extensionDecisions: 1 }),
          ...(improved ? { bestUpdates: 1 } : {}),
          ...(isDpTable ? { dpWrites: 1, startTableWrites: 1 } : {}),
        },
      },
    })
  }

  const nonemptyBest = makeLinearResult(best, bestStart, bestEnd)
  const { result: finalResult, policyCompared } = applySubarrayPolicy(
    objective,
    parsed.subarrayPolicy,
    nonemptyBest,
  )

  yield context.record({
    type: "kadane.result",
    locationKey: "kadane.return",
    metricDeltas: {},
    payload: {
      linearResult: finalResult,
      circularResult: null,
      summary: finalResult
        ? `${objective === "maximum" ? "Maximum" : "Minimum"} subarray sum = ${finalResult.sum} over range [${finalResult.start}, ${finalResult.endExclusive}) (length ${finalResult.length}).`
        : "No valid subarray found.",
      detail: {
        title: finalResult
          ? `${objective === "maximum" ? "Maximum" : "Minimum"} = ${finalResult.sum} at [${finalResult.start}, ${finalResult.endExclusive})`
          : "Completed",
        formula: finalResult
          ? `sum = ${finalResult.sum}, range = [${finalResult.start}, ${finalResult.endExclusive})`
          : "null",
        detail:
          policyCompared && finalResult && finalResult.length === 0
            ? `Allow-empty policy selected [0, 0) (sum 0) because nonempty optimum ${nonemptyBest.sum} did not improve on empty.`
            : `Completed ${parsed.variant} scan over ${n} elements.`,
        decision: "completed",
      },
      metricsDelta: policyCompared ? { policyComparisons: 1 } : {},
    },
  })
}
