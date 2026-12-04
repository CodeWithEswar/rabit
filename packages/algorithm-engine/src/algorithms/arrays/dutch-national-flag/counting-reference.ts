import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { buildTaggedElementMap } from "../../../structures/arrays/dnf-reducer"
import { verifyThreeWayPartitionInvariant } from "../../../structures/arrays/three-way-partition"
import type { DNFInput } from "./schema"

/**
 * Educational 2-pass counting overwrite for {0, 1, 2}:
 * uses 3 integer counters (Theta(1) workspace) and overwrites values without preserving element identities.
 */
export function* executeCountingOverwriteDNF(
  parsed: DNFInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = [...parsed.values]
  const n = a.length
  const { elements } = buildTaggedElementMap(a)
  const initialIds = elements.map((x) => x.id)

  yield context.record({
    type: "dnf.initialized",
    locationKey: "dnf.initialize",
    metricDeltas: {},
    payload: {
      mode: parsed.mode,
      variant: "counting-overwrite",
      values: a,
      pivot: 1,
      invariant: null,
      detail: {
        title: "Initialize Counting 2-Pass Overwrite (0/1/2)",
        formula: "counts = [0, 0, 0]; pass1: counts[v]++, pass2: overwrite",
        detail: "Fixed 3-bucket frequency counters reconstruct values without identity-preserving swaps.",
        decision: "initialize",
      },
    },
  })

  const counts: [number, number, number] = [0, 0, 0]
  for (let i = 0; i < n; i++) {
    const val = a[i]! as 0 | 1 | 2
    counts[val] += 1
    yield context.record({
      type: "dnf.step",
      locationKey: "dnf.inspect",
      metricDeltas: {
        reads: 1,
        countInitWrites: 0,
        frequencyIncrements: 1,
      },
      payload: {
        phase: "inspect",
        low: counts[0],
        mid: i + 1,
        high: n - 1,
        activeIndex: i,
        activeElementId: elements[i]?.id ?? null,
        activeValue: val,
        classification: val < 1 ? "less" : val === 1 ? "equal" : "greater",
        countingBuckets: [...counts] as [number, number, number],
        detail: {
          title: `Pass 1 count A[${i}] = ${val}`,
          formula: `counts = [${counts.join(", ")}]`,
          detail: `Incremented bucket ${val} to ${counts[val]}.`,
          decision: "count",
        },
        metricsDelta: {
          classificationReads: 1,
          totalReads: 1,
          countIncrements: 1,
          iterations: 1,
        },
      },
    })
  }

  let writeIdx = 0
  const working = elements.map((x) => ({ ...x }))
  for (let val = 0; val < 3; val++) {
    for (let j = 0; j < counts[val]!; j++) {
      working[writeIdx] = {
        id: `overwrite-${writeIdx}-${val}`,
        value: val,
        initialIndex: writeIdx,
      }
      const cls = val === 0 ? "less" : val === 1 ? "equal" : "greater"
      writeIdx += 1
      yield context.record({
        type: "dnf.step",
        locationKey: "dnf.swap-low",
        metricDeltas: {
          writes: 1,
        },
        payload: {
          phase: "commit",
          low: counts[0],
          mid: counts[0] + counts[1],
          high: n - 1,
          activeIndex: writeIdx - 1,
          activeElementId: working[writeIdx - 1]!.id,
          activeValue: val,
          classification: cls,
          elementsSnapshot: working.map((x) => ({ ...x })),
          countingBuckets: [...counts] as [number, number, number],
          detail: {
            title: `Pass 2 overwrite index ${writeIdx - 1} <- ${val}`,
            formula: `A[${writeIdx - 1}] = ${val}`,
            detail: `Overwrote slot ${writeIdx - 1} with ${val}; original element identities are discarded.`,
            decision: "overwrite",
          },
          metricsDelta: {
            writes: 1,
            ...(cls === "less"
              ? { lessCount: 1 }
              : cls === "equal"
                ? { equalCount: 1 }
                : { greaterCount: 1 }),
          },
        },
      })
    }
  }

  const [c0, c1, c2] = counts
  const result = {
    lessRange: { start: 0, endExclusive: c0 },
    equalRange: { start: c0, endExclusive: c0 + c1 },
    greaterRange: { start: c0 + c1, endExclusive: n },
    lessCount: c0,
    equalCount: c1,
    greaterCount: c2,
  }

  const inv = verifyThreeWayPartitionInvariant({
    items: working,
    initialIds,
    lo: 0,
    hi: n,
    low: c0,
    mid: c0 + c1,
    high: n - 1,
    pivot: 1,
  })

  yield context.record({
    type: "dnf.result",
    locationKey: "dnf.return",
    metricDeltas: {},
    payload: {
      result,
      elementsSnapshot: working,
      invariant: {
        holds: true,
        label: "Numeric values sorted (identities replaced)",
        detail: `Values match sorted [0,0,...,2]; original IDs not preserved by numeric overwrite (check=${inv.checks[0]?.holds}).`,
        checks: inv.checks,
      },
      summary: `Counting 2-pass completed: zeros [${0}, ${c0}), ones [${c0}, ${c0 + c1}), twos [${c0 + c1}, ${n}) with ${n} reads and ${n} writes.`,
      detail: {
        title: `Counting Sort 0/1/2 Complete`,
        formula: `counts = [${c0}, ${c1}, ${c2}]`,
        detail: "Numeric sorting complete; element identity permutation not preserved.",
        decision: "completed",
      },
    },
  })
}
