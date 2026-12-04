import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { buildTaggedElementMap } from "../../../structures/arrays/dnf-reducer"
import {
  runThreeWayPartitionKernel,
  verifyThreeWayPartitionInvariant,
} from "../../../structures/arrays/three-way-partition"
import { executeCountingOverwriteDNF } from "./counting-reference"
import { dnfInputSchema, type DNFInput } from "./schema"
import { executeStableBucketDNF } from "./stable-reference"

export function* executeDutchNationalFlag(
  input: DNFInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variantOverride?: string,
): Generator<ExecutionEvent, void, void> {
  const isVariantId =
    variantOverride === "canonical" ||
    variantOverride === "counting-overwrite" ||
    variantOverride === "stable-buckets"
  const isModeId =
    variantOverride === "sort-three-values" ||
    variantOverride === "partition-around-pivot"

  const effectiveMode = isModeId ? variantOverride : input.mode
  const effectiveVariant =
    isVariantId && variantOverride !== "canonical"
      ? variantOverride
      : input.variant

  const parsed = dnfInputSchema.parse({
    ...input,
    mode: effectiveMode,
    variant: effectiveVariant,
  })

  if (parsed.variant === "counting-overwrite") {
    yield* executeCountingOverwriteDNF(parsed, context)
    return
  }

  if (parsed.variant === "stable-buckets") {
    yield* executeStableBucketDNF(parsed, context)
    return
  }

  const { elements } = buildTaggedElementMap(parsed.values)
  const initialIds = elements.map((x) => x.id)
  const working = elements.map((x) => ({ ...x }))
  const n = working.length
  const pivot = parsed.pivot

  const initialInv = verifyThreeWayPartitionInvariant({
    items: working,
    initialIds,
    lo: 0,
    hi: n,
    low: 0,
    mid: 0,
    high: n - 1,
    pivot,
  })

  yield context.record({
    type: "dnf.initialized",
    locationKey: "dnf.initialize",
    metricDeltas: {
      loopEvaluations: 1,
    },
    payload: {
      mode: parsed.mode,
      variant: "canonical",
      values: parsed.values,
      pivot,
      invariant: {
        holds: initialInv.holds,
        label:
          n === 0
            ? "Empty range satisfies all four partition regions vacuously"
            : `Initial invariant: unknown = [0, ${n}), all partitioned regions empty`,
        detail: `low = 0, mid = 0, high = ${n - 1}, remaining unknown = ${n}.`,
        checks: initialInv.checks,
      },
      detail: {
        title: `Initialize 3-Pointer DNF (pivot = ${pivot})`,
        formula: `low = 0, mid = 0, high = ${n - 1}`,
        detail:
          n === 0
            ? "Empty input terminates immediately because mid (0) > high (-1)."
            : `All ${n} element(s) start in unknown region [0, ${n}).`,
        decision: "initialize",
      },
    },
  })

  const runResult = yield* runThreeWayPartitionKernel({
    items: working,
    lo: 0,
    hi: n,
    pivot,
    emitEvents: true,
    context,
    *onStep(step) {
      const inv = verifyThreeWayPartitionInvariant({
        items: step.elementsSnapshot,
        initialIds,
        lo: 0,
        hi: n,
        low: step.low,
        mid: step.mid,
        high: step.high,
        pivot,
      })
      const unknown = Math.max(0, step.high - step.mid + 1)

      yield context.record({
        type: "dnf.step",
        locationKey: step.locationKey,
        metricDeltas: {
          iterations: step.metricDeltas.iterations ?? 0,
          classificationReads: step.metricDeltas.classificationReads ?? 0,
          swapReads: step.metricDeltas.swapReads ?? 0,
          reads: step.genericDeltas.reads ?? 0,
          writes: step.genericDeltas.writes ?? 0,
          comparisons: step.genericDeltas.comparisons ?? 0,
          lessComparisons: step.metricDeltas.lessComparisons ?? 0,
          pointerComparisons: step.metricDeltas.pointerComparisons ?? 0,
          swaps: step.genericDeltas.swaps ?? 0,
          physicalSwaps: step.metricDeltas.physicalSwaps ?? 0,
          skippedSwaps: step.genericDeltas.skippedSwaps ?? 0,
          skippedSelfSwaps: step.metricDeltas.skippedSelfSwaps ?? 0,
          pointerMovements: step.genericDeltas.pointerMovements ?? 0,
          lowIncrements: step.metricDeltas.lowIncrements ?? 0,
          midIncrements: step.metricDeltas.midIncrements ?? 0,
          highDecrements: step.metricDeltas.highDecrements ?? 0,
          loopEvaluations: step.metricDeltas.loopEvaluations ?? 0,
        },
        payload: {
          phase: step.phase,
          low: step.low,
          mid: step.mid,
          high: step.high,
          activeIndex: step.activeIndex,
          activeElementId: step.activeElementId,
          activeValue: step.activeValue,
          classification: step.classification,
          elementsSnapshot: step.elementsSnapshot,
          swapInfo: step.swapInfo,
          invariant: {
            holds: inv.holds,
            label: inv.holds
              ? `Invariant holds (unknown = ${unknown})`
              : "Partition invariant violation",
            detail: `< pivot [0, ${step.low}) · = pivot [${step.low}, ${step.mid}) · unknown [${step.mid}, ${step.high + 1}) · > pivot [${step.high + 1}, ${n})`,
            checks: inv.checks,
          },
          detail: {
            title: step.title,
            formula: step.formula,
            detail: step.detail,
            decision: step.decision,
          },
          metricsDelta: step.metricDeltas,
        },
      })
    },
  })

  const finalInv = verifyThreeWayPartitionInvariant({
    items: working,
    initialIds,
    lo: 0,
    hi: n,
    low: runResult.low,
    mid: runResult.mid,
    high: runResult.high,
    pivot,
  })

  const { lessRange, equalRange, greaterRange, lessCount, equalCount, greaterCount } =
    runResult.result
  const m = runResult.metrics

  yield context.record({
    type: "dnf.result",
    locationKey: "dnf.return",
    metricDeltas: {},
    payload: {
      result: runResult.result,
      elementsSnapshot: working,
      invariant: {
        holds: finalInv.holds,
        label: "Partition invariant verified upon termination (unknown empty)",
        detail: `less [0, ${lessRange.endExclusive}) (${lessCount}), equal [${equalRange.start}, ${equalRange.endExclusive}) (${equalCount}), greater [${greaterRange.start}, ${greaterRange.endExclusive}) (${greaterCount}).`,
        checks: finalInv.checks,
      },
      summary: `Partitioned ${n} elements around pivot ${pivot}: < [${lessRange.start}, ${lessRange.endExclusive}) (${lessCount}), = [${equalRange.start}, ${equalRange.endExclusive}) (${equalCount}), > [${greaterRange.start}, ${greaterRange.endExclusive}) (${greaterCount}) in ${m.physicalSwaps} physical swaps and ${m.totalValueComparisons} value comparisons.`,
      detail: {
        title: "Three-Way Partition Complete",
        formula: `low = ${runResult.low}, mid = ${runResult.mid}, high = ${runResult.high}`,
        detail: `${m.iterations} iterations · ${m.physicalSwaps} swaps (${m.skippedSelfSwaps} skipped self-swaps) · ${m.totalReads} reads · ${m.writes} writes.`,
        decision: "completed",
      },
    },
  })
}
