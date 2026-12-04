import type { ArrayItemState, ExecutionContextInterface } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type { DNFMetrics, DNFResult } from "./dnf-state"

export interface PartitionThreeWayStepRecord {
  phase: "compare" | "swap" | "commit"
  activeIndex: number | null
  activeElementId: string | null
  activeValue: number | null
  classification: "less" | "equal" | "greater" | null
  low: number
  mid: number
  high: number
  elementsSnapshot: ArrayItemState[]
  swapInfo: { a: number; b: number; skipped: boolean; note: string } | null
  title: string
  formula: string
  detail: string
  decision: string
  locationKey: string
  metricDeltas: Partial<Record<keyof DNFMetrics, number>>
  genericDeltas: Record<string, number>
}

export interface ThreeWayPartitionRunResult {
  lo: number
  hi: number
  low: number
  mid: number
  high: number
  result: DNFResult
  metrics: DNFMetrics
}

export function verifyThreeWayPartitionInvariant(params: {
  items: readonly ArrayItemState[]
  initialIds: readonly string[]
  lo: number
  hi: number
  low: number
  mid: number
  high: number
  pivot: number
}): {
  holds: boolean
  checks: Array<{ label: string; holds: boolean; detail: string }>
} {
  const { items, initialIds, lo, hi, low, mid, high, pivot } = params
  const boundsOk =
    lo <= low && low <= mid && mid <= high + 1 && high + 1 <= hi
  let lessOk = true
  let equalOk = true
  let greaterOk = true

  for (let i = lo; i < low; i++) {
    if (items[i]!.value >= pivot) lessOk = false
  }
  for (let i = low; i < mid; i++) {
    if (items[i]!.value !== pivot) equalOk = false
  }
  for (let i = high + 1; i < hi; i++) {
    if (items[i]!.value <= pivot) greaterOk = false
  }

  const currentIds = items.map((x) => x.id)
  const expectedSet = new Set(initialIds)
  const identitiesOk =
    currentIds.length === initialIds.length &&
    new Set(currentIds).size === initialIds.length &&
    currentIds.every((id) => expectedSet.has(id))

  const checks = [
    {
      label: `All [${lo}, ${low}) values < ${pivot}`,
      holds: lessOk,
      detail: `${low - lo} element(s) in less region`,
    },
    {
      label: `All [${low}, ${mid}) values = ${pivot}`,
      holds: equalOk,
      detail: `${mid - low} element(s) in equal region`,
    },
    {
      label: `All [${high + 1}, ${hi}) values > ${pivot}`,
      holds: greaterOk,
      detail: `${hi - (high + 1)} element(s) in greater region`,
    },
    {
      label: "All stable element identities preserved",
      holds: identitiesOk,
      detail: `${initialIds.length} distinct IDs form exact permutation`,
    },
    {
      label: `Pointer order ${lo} <= ${low} <= ${mid} <= ${high + 1} <= ${hi}`,
      holds: boundsOk,
      detail: `Remaining unknown = ${Math.max(0, high - mid + 1)}`,
    },
  ]

  return {
    holds: checks.every((c) => c.holds),
    checks,
  }
}

/**
 * Shared range-aware in-place Dutch National Flag 3-way partition kernel over [lo, hi).
 * Preserves stable element identities, skips physical self-swaps, and reports exact branch metrics.
 */
export function* runThreeWayPartitionKernel(params: {
  items: ArrayItemState[]
  lo: number
  hi: number
  pivot: number
  emitEvents?: boolean
  onStep?: (step: PartitionThreeWayStepRecord) => Generator<ExecutionEvent, void, void>
  context?: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, ThreeWayPartitionRunResult, void> {
  const { items, lo, hi, pivot, emitEvents = false, onStep } = params
  let low = lo
  let mid = lo
  let high = hi - 1

  const metrics: DNFMetrics = {
    iterations: 0,
    classificationReads: 0,
    swapReads: 0,
    totalReads: 0,
    writes: 0,
    lessComparisons: 0,
    equalityComparisons: 0,
    totalValueComparisons: 0,
    pointerComparisons: 0,
    loopEvaluations: 1, // initial loop check
    physicalSwaps: 0,
    skippedSelfSwaps: 0,
    lessCount: 0,
    equalCount: 0,
    greaterCount: 0,
    lowIncrements: 0,
    midIncrements: 0,
    highDecrements: 0,
    remainingUnknown: Math.max(0, high - mid + 1),
    countIncrements: 0,
    auxBucketSlots: 0,
  }

  while (mid <= high) {
    metrics.iterations += 1
    metrics.loopEvaluations += 1
    const active = items[mid]!
    const value = active.value
    metrics.classificationReads += 1
    metrics.totalReads += 1
    metrics.lessComparisons += 1
    metrics.totalValueComparisons += 1

    if (value < pivot) {
      metrics.lessCount += 1
      metrics.pointerComparisons += 1
      const skipped = low === mid
      let stepSwapReads = 0
      let stepWrites = 0
      let physicalSwap = 0
      let skippedSwap = 0

      if (!skipped) {
        const tmp = items[low]!
        items[low] = items[mid]!
        items[mid] = tmp
        stepSwapReads = 2
        stepWrites = 2
        physicalSwap = 1
      } else {
        skippedSwap = 1
      }

      metrics.swapReads += stepSwapReads
      metrics.totalReads += stepSwapReads
      metrics.writes += stepWrites
      metrics.physicalSwaps += physicalSwap
      metrics.skippedSelfSwaps += skippedSwap
      metrics.lowIncrements += 1
      metrics.midIncrements += 1
      const prevLow = low
      const prevMid = mid
      low += 1
      mid += 1
      metrics.remainingUnknown = Math.max(0, high - mid + 1)

      if (emitEvents && onStep) {
        yield* onStep({
          phase: "commit",
          activeIndex: prevMid,
          activeElementId: active.id,
          activeValue: value,
          classification: "less",
          low,
          mid,
          high,
          elementsSnapshot: items.map((x) => ({ ...x })),
          swapInfo: {
            a: prevLow,
            b: prevMid,
            skipped,
            note: skipped
              ? `low === mid (${prevLow}); skipped self-swap`
              : `swapped [${prevLow}] and [${prevMid}]`,
          },
          title: `A[${prevMid}] = ${value} < pivot (${pivot})`,
          formula: `${value} < ${pivot} (true) -> low=${low}, mid=${mid}`,
          detail: skipped
            ? `${value} belongs to less region; low === mid (${prevLow}) skips self-swap, advance low & mid.`
            : `${value} belongs to less region; swap [${prevLow}] <-> [${prevMid}] to shift equal item right, advance low & mid.`,
          decision: "less",
          locationKey: skipped ? "dnf.increment-low" : "dnf.swap-low",
          metricDeltas: {
            iterations: 1,
            classificationReads: 1,
            swapReads: stepSwapReads,
            totalReads: 1 + stepSwapReads,
            writes: stepWrites,
            lessComparisons: 1,
            totalValueComparisons: 1,
            pointerComparisons: 1,
            loopEvaluations: 1,
            physicalSwaps: physicalSwap,
            skippedSelfSwaps: skippedSwap,
            lessCount: 1,
            lowIncrements: 1,
            midIncrements: 1,
          },
          genericDeltas: {
            reads: 1 + stepSwapReads,
            writes: stepWrites,
            comparisons: 1,
            swaps: physicalSwap,
            skippedSwaps: skippedSwap,
            pointerMovements: 2,
          },
        })
      }
    } else {
      metrics.equalityComparisons += 1
      metrics.totalValueComparisons += 1

      if (value === pivot) {
        metrics.equalCount += 1
        metrics.midIncrements += 1
        const prevMid = mid
        mid += 1
        metrics.remainingUnknown = Math.max(0, high - mid + 1)

        if (emitEvents && onStep) {
          yield* onStep({
            phase: "commit",
            activeIndex: prevMid,
            activeElementId: active.id,
            activeValue: value,
            classification: "equal",
            low,
            mid,
            high,
            elementsSnapshot: items.map((x) => ({ ...x })),
            swapInfo: null,
            title: `A[${prevMid}] = ${value} === pivot (${pivot})`,
            formula: `${value} === ${pivot} -> mid=${mid}`,
            detail: `${value} extends equal region [${low}, ${mid}); advance mid only.`,
            decision: "equal",
            locationKey: "dnf.increment-mid",
            metricDeltas: {
              iterations: 1,
              classificationReads: 1,
              totalReads: 1,
              lessComparisons: 1,
              equalityComparisons: 1,
              totalValueComparisons: 2,
              loopEvaluations: 1,
              equalCount: 1,
              midIncrements: 1,
            },
            genericDeltas: {
              reads: 1,
              comparisons: 2,
              pointerMovements: 1,
            },
          })
        }
      } else {
        metrics.greaterCount += 1
        metrics.pointerComparisons += 1
        const skipped = mid === high
        let stepSwapReads = 0
        let stepWrites = 0
        let physicalSwap = 0
        let skippedSwap = 0

        if (!skipped) {
          const tmp = items[mid]!
          items[mid] = items[high]!
          items[high] = tmp
          stepSwapReads = 2
          stepWrites = 2
          physicalSwap = 1
        } else {
          skippedSwap = 1
        }

        metrics.swapReads += stepSwapReads
        metrics.totalReads += stepSwapReads
        metrics.writes += stepWrites
        metrics.physicalSwaps += physicalSwap
        metrics.skippedSelfSwaps += skippedSwap
        metrics.highDecrements += 1
        const prevMid = mid
        const prevHigh = high
        high -= 1
        metrics.remainingUnknown = Math.max(0, high - mid + 1)

        if (emitEvents && onStep) {
          yield* onStep({
            phase: "commit",
            activeIndex: prevMid,
            activeElementId: active.id,
            activeValue: value,
            classification: "greater",
            low,
            mid,
            high,
            elementsSnapshot: items.map((x) => ({ ...x })),
            swapInfo: {
              a: prevMid,
              b: prevHigh,
              skipped,
              note: skipped
                ? `mid === high (${prevMid}); skipped self-swap`
                : `swapped [${prevMid}] and [${prevHigh}]; mid stays ${mid}`,
            },
            title: `A[${prevMid}] = ${value} > pivot (${pivot})`,
            formula: `${value} > ${pivot} -> high=${high}, mid=${mid} (unchanged)`,
            detail: skipped
              ? `Last unknown slot mid === high (${prevMid}) moves to greater region; decrement high to ${high}.`
              : `Swap A[${prevMid}] (${value}) with A[${prevHigh}]; decrement high to ${high} and keep mid = ${mid} unchanged to inspect incoming element.`,
            decision: "greater",
            locationKey: skipped ? "dnf.decrement-high" : "dnf.swap-high",
            metricDeltas: {
              iterations: 1,
              classificationReads: 1,
              swapReads: stepSwapReads,
              totalReads: 1 + stepSwapReads,
              writes: stepWrites,
              lessComparisons: 1,
              equalityComparisons: 1,
              totalValueComparisons: 2,
              pointerComparisons: 1,
              loopEvaluations: 1,
              physicalSwaps: physicalSwap,
              skippedSelfSwaps: skippedSwap,
              greaterCount: 1,
              highDecrements: 1,
            },
            genericDeltas: {
              reads: 1 + stepSwapReads,
              writes: stepWrites,
              comparisons: 2,
              swaps: physicalSwap,
              skippedSwaps: skippedSwap,
              pointerMovements: 1,
            },
          })
        }
      }
    }
  }

  return {
    lo,
    hi,
    low,
    mid,
    high,
    metrics,
    result: {
      lessRange: { start: lo, endExclusive: low },
      equalRange: { start: low, endExclusive: mid },
      greaterRange: { start: mid, endExclusive: hi },
      lessCount: low - lo,
      equalCount: mid - low,
      greaterCount: hi - mid,
    },
  }
}
