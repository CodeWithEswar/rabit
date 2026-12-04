import type { ArrayItemState, ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  PivotCandidateInfo,
  PivotStrategy,
} from "../../../structures/partition/partition-state"

export function resolvePivotStrategy(variant?: string): PivotStrategy {
  switch (variant) {
    case "first":
    case "middle":
    case "random":
    case "median-of-three":
    case "three-way":
    case "last":
      return variant
    default:
      return "last"
  }
}

export interface PivotSelectionOutcome {
  pivotIndex: number
  pivotValue: number
  pivotElementId: string
  candidates: PivotCandidateInfo[]
  pivotComparisons: number
  rationale: string
}

/**
 * Selects a pivot index strictly inside `[lo, hi)` using the active strategy
 * and emits instrumented candidate/comparison events directly into the trace.
 */
export function* selectPivotForRange(
  items: readonly ArrayItemState[],
  lo: number,
  hi: number,
  depth: number,
  frameId: string,
  strategy: PivotStrategy,
  ctx: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, PivotSelectionOutcome, void> {
  const lastIdx = hi - 1
  const midIdx = lo + Math.floor((hi - lo - 1) / 2)

  if (strategy === "last") {
    const item = items[lastIdx]!
    const candidates: PivotCandidateInfo[] = [
      { index: lastIdx, value: item.value, role: "last", itemId: item.id },
    ]
    yield ctx.record({
      type: "pivot.candidates_identified",
      payload: { frameId, lo, hi, strategy, candidates },
      locationKey: "select_pivot",
    })
    const rationale = `Last-element strategy picks index [${lastIdx}] (value ${item.value}) at hi - 1.`
    yield ctx.record({
      type: "pivot.selected",
      payload: {
        frameId,
        pivotIndex: lastIdx,
        pivotValue: item.value,
        pivotElementId: item.id,
        strategy,
        rationale,
      },
      locationKey: "select_pivot",
    })
    return {
      pivotIndex: lastIdx,
      pivotValue: item.value,
      pivotElementId: item.id,
      candidates,
      pivotComparisons: 0,
      rationale,
    }
  }

  if (strategy === "first" || strategy === "three-way") {
    const item = items[lo]!
    const candidates: PivotCandidateInfo[] = [
      { index: lo, value: item.value, role: "first", itemId: item.id },
    ]
    yield ctx.record({
      type: "pivot.candidates_identified",
      payload: { frameId, lo, hi, strategy, candidates },
      locationKey: "select_pivot",
    })
    const rationale =
      strategy === "three-way"
        ? `Three-way (DNF) strategy selects range head [${lo}] (value ${item.value}) to partition [${lo}, ${hi}) into <, =, > bands.`
        : `First-element strategy picks range start [${lo}] (value ${item.value}) before relocating to [${lastIdx}].`
    yield ctx.record({
      type: "pivot.selected",
      payload: {
        frameId,
        pivotIndex: lo,
        pivotValue: item.value,
        pivotElementId: item.id,
        strategy,
        rationale,
      },
      locationKey: "select_pivot",
    })
    return {
      pivotIndex: lo,
      pivotValue: item.value,
      pivotElementId: item.id,
      candidates,
      pivotComparisons: 0,
      rationale,
    }
  }

  if (strategy === "middle") {
    const item = items[midIdx]!
    const candidates: PivotCandidateInfo[] = [
      { index: midIdx, value: item.value, role: "middle", itemId: item.id },
    ]
    yield ctx.record({
      type: "pivot.candidates_identified",
      payload: { frameId, lo, hi, strategy, candidates },
      locationKey: "select_pivot",
    })
    const rationale = `Middle-position strategy picks index lo + floor((hi - lo - 1)/2) = [${midIdx}] (value ${item.value}). This selects the middle slot, not necessarily the median value.`
    yield ctx.record({
      type: "pivot.selected",
      payload: {
        frameId,
        pivotIndex: midIdx,
        pivotValue: item.value,
        pivotElementId: item.id,
        strategy,
        rationale,
      },
      locationKey: "select_pivot",
    })
    return {
      pivotIndex: midIdx,
      pivotValue: item.value,
      pivotElementId: item.id,
      candidates,
      pivotComparisons: 0,
      rationale,
    }
  }

  if (strategy === "random") {
    const span = hi - lo
    const pickedIdx = lo + Math.floor(ctx.random() * span)
    const clampedIdx = Math.max(lo, Math.min(lastIdx, pickedIdx))
    const item = items[clampedIdx]!
    const candidates: PivotCandidateInfo[] = [
      { index: clampedIdx, value: item.value, role: "random", itemId: item.id },
    ]
    yield ctx.record({
      type: "pivot.candidates_identified",
      payload: { frameId, lo, hi, strategy, candidates },
      locationKey: "select_pivot",
    })
    const rationale = `Seeded PRNG (seed ${ctx.seed}, depth ${depth}) uniformly sampled index [${clampedIdx}] (value ${item.value}) inside [${lo}, ${hi}).`
    yield ctx.record({
      type: "pivot.selected",
      payload: {
        frameId,
        pivotIndex: clampedIdx,
        pivotValue: item.value,
        pivotElementId: item.id,
        strategy,
        rationale,
      },
      locationKey: "select_pivot",
    })
    return {
      pivotIndex: clampedIdx,
      pivotValue: item.value,
      pivotElementId: item.id,
      candidates,
      pivotComparisons: 0,
      rationale,
    }
  }

  // Median-of-three candidate inspection without native Array.prototype.sort
  const firstCand: PivotCandidateInfo = {
    index: lo,
    value: items[lo]!.value,
    role: "first",
    itemId: items[lo]!.id,
  }
  const middleCand: PivotCandidateInfo = {
    index: midIdx,
    value: items[midIdx]!.value,
    role: "middle",
    itemId: items[midIdx]!.id,
  }
  const lastCand: PivotCandidateInfo = {
    index: lastIdx,
    value: items[lastIdx]!.value,
    role: "last",
    itemId: items[lastIdx]!.id,
  }

  // Handle 2-element range deterministically with distinct positions [lo, hi - 1]
  if (hi - lo === 2) {
    const candidates = [firstCand, lastCand]
    yield ctx.record({
      type: "pivot.candidates_identified",
      payload: { frameId, lo, hi, strategy, candidates },
      locationKey: "select_pivot",
    })
    const outcome =
      firstCand.value < lastCand.value
        ? "lt"
        : firstCand.value === lastCand.value
          ? "eq"
          : "gt"
    yield ctx.record({
      type: "pivot.candidate_compared",
      payload: {
        frameId,
        leftCandidate: firstCand,
        rightCandidate: lastCand,
        outcome,
        note: `Two-element median check: first ${firstCand.value} <= last ${lastCand.value} -> ${firstCand.value <= lastCand.value}.`,
      },
      metricDeltas: { pivotComparisons: 1, reads: 2 },
      locationKey: "compare_pivot_candidates",
    })
    const chosen = firstCand.value <= lastCand.value ? firstCand : lastCand
    const rationale = `Median-of-three on length-2 range picked ${chosen.role} candidate [${chosen.index}] (${chosen.value}).`
    yield ctx.record({
      type: "pivot.selected",
      payload: {
        frameId,
        pivotIndex: chosen.index,
        pivotValue: chosen.value,
        pivotElementId: chosen.itemId,
        strategy,
        rationale,
      },
      locationKey: "select_pivot",
    })
    return {
      pivotIndex: chosen.index,
      pivotValue: chosen.value,
      pivotElementId: chosen.itemId,
      candidates,
      pivotComparisons: 1,
      rationale,
    }
  }

  const candidates = [firstCand, middleCand, lastCand]
  yield ctx.record({
    type: "pivot.candidates_identified",
    payload: { frameId, lo, hi, strategy, candidates },
    locationKey: "select_pivot",
  })

  let cmpCount = 0
  const comparePair = (
    c1: PivotCandidateInfo,
    c2: PivotCandidateInfo,
    notePrefix: string,
  ): {
    le: boolean
    event: ExecutionEvent
  } => {
    cmpCount += 1
    const outcome: "lt" | "eq" | "gt" =
      c1.value < c2.value ? "lt" : c1.value === c2.value ? "eq" : "gt"
    const le = c1.value <= c2.value
    const evt = ctx.record({
      type: "pivot.candidate_compared",
      payload: {
        frameId,
        leftCandidate: c1,
        rightCandidate: c2,
        outcome,
        note: `${notePrefix}: ${c1.role} [${c1.index}]=${c1.value} <= ${c2.role} [${c2.index}]=${c2.value} -> ${le}.`,
      },
      metricDeltas: { pivotComparisons: 1, reads: 2 },
      locationKey: "compare_pivot_candidates",
    })
    return { le, event: evt }
  }

  let median: PivotCandidateInfo
  const c12 = comparePair(firstCand, middleCand, "Compare first vs middle")
  yield c12.event

  if (c12.le) {
    const c23 = comparePair(middleCand, lastCand, "Compare middle vs last")
    yield c23.event
    if (c23.le) {
      median = middleCand
    } else {
      const c13 = comparePair(firstCand, lastCand, "Compare first vs last")
      yield c13.event
      median = c13.le ? lastCand : firstCand
    }
  } else {
    const c13 = comparePair(firstCand, lastCand, "Compare first vs last")
    yield c13.event
    if (c13.le) {
      median = firstCand
    } else {
      const c23 = comparePair(middleCand, lastCand, "Compare middle vs last")
      yield c23.event
      median = c23.le ? lastCand : middleCand
    }
  }

  const rationale = `Median-of-three selected ${median.role} [${median.index}] (${median.value}) from {first=${firstCand.value}, middle=${middleCand.value}, last=${lastCand.value}} in ${cmpCount} comparison(s).`
  yield ctx.record({
    type: "pivot.selected",
    payload: {
      frameId,
      pivotIndex: median.index,
      pivotValue: median.value,
      pivotElementId: median.itemId,
      strategy,
      rationale,
    },
    locationKey: "select_pivot",
  })

  return {
    pivotIndex: median.index,
    pivotValue: median.value,
    pivotElementId: median.itemId,
    candidates,
    pivotComparisons: cmpCount,
    rationale,
  }
}
