import type { ArrayItemState, ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { buildTaggedElementMap } from "../../../structures/arrays/dnf-reducer"
import { verifyThreeWayPartitionInvariant } from "../../../structures/arrays/three-way-partition"
import type { DNFInput } from "./schema"

/**
 * Educational Θ(n)-auxiliary-space stable 3-bucket partition preserving exact relative order & element identities.
 */
export function* executeStableBucketDNF(
  parsed: DNFInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const { elements } = buildTaggedElementMap(parsed.values)
  const initialIds = elements.map((x) => x.id)
  const n = elements.length
  const pivot = parsed.pivot

  const less: ArrayItemState[] = []
  const equal: ArrayItemState[] = []
  const greater: ArrayItemState[] = []

  yield context.record({
    type: "dnf.initialized",
    locationKey: "dnf.initialize",
    metricDeltas: {},
    payload: {
      mode: parsed.mode,
      variant: "stable-buckets",
      values: parsed.values,
      pivot,
      invariant: null,
      detail: {
        title: `Initialize Stable 3-Bucket Partition (pivot = ${pivot})`,
        formula: "less = [], equal = [], greater = [] (Theta(n) aux)",
        detail: `Preserves exact relative order within each bucket using ${n} auxiliary reference slots.`,
        decision: "initialize",
      },
    },
  })

  for (let i = 0; i < n; i++) {
    const el = elements[i]!
    const isLess = el.value < pivot
    const isEq = !isLess && el.value === pivot
    const cls = isLess ? "less" : isEq ? "equal" : "greater"

    if (isLess) less.push(el)
    else if (isEq) equal.push(el)
    else greater.push(el)

    yield context.record({
      type: "dnf.step",
      locationKey: "dnf.inspect",
      metricDeltas: {
        reads: 1,
        comparisons: isLess ? 1 : 2,
        auxiliaryWrites: 1,
      },
      payload: {
        phase: "compare",
        low: less.length,
        mid: i + 1,
        high: n - 1,
        activeIndex: i,
        activeElementId: el.id,
        activeValue: el.value,
        classification: cls,
        stableBuckets: {
          less: less.map((x) => ({ ...x })),
          equal: equal.map((x) => ({ ...x })),
          greater: greater.map((x) => ({ ...x })),
        },
        detail: {
          title: `Appended ${el.value} (${el.id}) to "${cls}" bucket`,
          formula: `${cls}.push(${el.value})`,
          detail: `Stable relative order inside "${cls}" preserved.`,
          decision: cls,
        },
        metricsDelta: {
          iterations: 1,
          classificationReads: 1,
          totalReads: 1,
          lessComparisons: 1,
          equalityComparisons: isLess ? 0 : 1,
          totalValueComparisons: isLess ? 1 : 2,
          auxBucketSlots: 1,
          ...(isLess
            ? { lessCount: 1 }
            : isEq
              ? { equalCount: 1 }
              : { greaterCount: 1 }),
        },
      },
    })
  }

  const out = [...less, ...equal, ...greater]
  const result = {
    lessRange: { start: 0, endExclusive: less.length },
    equalRange: { start: less.length, endExclusive: less.length + equal.length },
    greaterRange: { start: less.length + equal.length, endExclusive: n },
    lessCount: less.length,
    equalCount: equal.length,
    greaterCount: greater.length,
  }
  const inv = verifyThreeWayPartitionInvariant({
    items: out,
    initialIds,
    lo: 0,
    hi: n,
    low: less.length,
    mid: less.length + equal.length,
    high: n - 1,
    pivot,
  })

  yield context.record({
    type: "dnf.result",
    locationKey: "dnf.return",
    metricDeltas: {
      outputWrites: n,
    },
    payload: {
      result,
      elementsSnapshot: out,
      invariant: {
        holds: inv.holds,
        label: "Stable 3-bucket invariant holds",
        detail: `Concatenated less (${less.length}), equal (${equal.length}), greater (${greater.length}) preserving relative ties.`,
        checks: inv.checks,
      },
      summary: `Stable 3-bucket partition complete: less [${0}, ${less.length}), equal [${less.length}, ${less.length + equal.length}), greater [${less.length + equal.length}, ${n}).`,
      detail: {
        title: "Stable Partition Complete",
        formula: `[...less, ...equal, ...greater] (Theta(n) aux)`,
        detail: "Identities and duplicate relative ordering preserved.",
        decision: "completed",
      },
      metricsDelta: {
        writes: n,
      },
    },
  })
}
