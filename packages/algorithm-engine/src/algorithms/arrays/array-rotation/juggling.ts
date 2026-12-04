import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { ArraySlot } from "../../../structures/arrays/array-storage"
import { executeEuclideanGcdWithTrace } from "../../../structures/math/gcd"
import { positiveModulo } from "../../../structures/math/positive-modulo"
import { computeRotationCycles } from "./cycle-decomposition"

export interface JugglingRotationResult {
  gcd: number
  cyclesCount: number
  cycleLength: number
  gcdRemainderOperations: number
  completedCycles: number
  reads: number
  writes: number
  tempAssignments: number
  internalMovements: number
  cycleClosingWrites: number
  cycleNextCalculations: number
  cycleClosureChecks: number
  currentIndexUpdates: number
}

export function* runJugglingRotation(params: {
  slots: ArraySlot[]
  logicalLength: number
  effectiveLeftDistance: number
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, JugglingRotationResult, void> {
  const { slots, logicalLength: n, effectiveLeftDistance: d, context } = params

  const gcdTrace = yield* executeEuclideanGcdWithTrace({
    a: n,
    b: d,
    context,
  })
  const g = gcdTrace.gcd
  const decomp = computeRotationCycles(n, d)

  let reads = 0
  let writes = 0
  let tempAssignments = 0
  let internalMovements = 0
  let cycleClosingWrites = 0
  let cycleNextCalculations = 0
  let cycleClosureChecks = 0
  let currentIndexUpdates = 0

  for (let start = 0; start < g; start++) {
    const cycleIndex = start + 1
    const cycleMeta = decomp.cycles[start]

    yield context.record({
      type: "rotation.cycle.started",
      locationKey: "cycle.initialize",
      payload: {
        cycleIndex,
        startIndex: start,
        totalCycles: g,
        cycleLength: decomp.cycleLength,
        sequence: cycleMeta?.sequence ?? [start],
      },
    })

    const startSlot = slots[start]
    if (startSlot?.kind !== "occupied") {
      throw new Error(`Expected occupied slot at [${start}].`)
    }
    const tempElement = { ...startSlot.element }

    reads += 1
    yield context.record({
      type: "element.read",
      locationKey: "cycle.capture",
      metricDeltas: { reads: 1 },
      payload: {
        index: start,
        value: tempElement.value,
      },
    })

    tempAssignments += 1
    yield context.record({
      type: "variable.set",
      locationKey: "cycle.capture",
      metricDeltas: { tempAssignments: 1 },
      payload: {
        name: "temp",
        value: tempElement.value,
        scope: "local",
      },
    })

    let current = start

    while (true) {
      const next = positiveModulo(current + d, n)
      const wrapped = current + d >= n
      cycleNextCalculations += 1

      yield context.record({
        type: "rotation.cycle.next-index",
        locationKey: "cycle.next-index",
        metricDeltas: { cycleNextCalculations: 1, moduloEvaluations: 1 },
        payload: {
          cycleIndex,
          currentIndex: current,
          nextIndex: next,
          effectiveLeftDistance: d,
          length: n,
          wrapped,
        },
      })

      const closed = next === start
      cycleClosureChecks += 1

      yield context.record({
        type: "rotation.cycle.closure-checked",
        locationKey: "cycle.check-closure",
        metricDeltas: { cycleClosureChecks: 1 },
        payload: {
          cycleIndex,
          currentIndex: current,
          nextIndex: next,
          startIndex: start,
          closed,
        },
      })

      if (closed) {
        break
      }

      const nextSlot = slots[next]
      const currentSlot = slots[current]
      if (nextSlot?.kind !== "occupied" || currentSlot?.kind !== "occupied") {
        throw new Error(`Expected occupied slots at [${current}] and [${next}].`)
      }
      const moved = { ...nextSlot.element }

      reads += 1
      yield context.record({
        type: "element.read",
        locationKey: "cycle.copy",
        metricDeltas: { reads: 1 },
        payload: {
          index: next,
          value: moved.value,
        },
      })

      slots[current] = { kind: "occupied", element: moved }
      writes += 1
      internalMovements += 1
      yield context.record({
        type: "element.write",
        locationKey: "cycle.copy",
        metricDeltas: {
          writes: 1,
          internalMovements: 1,
          finalizedElements: 1,
        },
        payload: {
          index: current,
          previousValue: currentSlot.element.value,
          nextValue: moved.value,
          itemId: moved.id,
          initialIndex: moved.initialIndex,
        },
      })

      current = next
      currentIndexUpdates += 1
      yield context.record({
        type: "pointer.move",
        locationKey: "cycle.advance",
        metricDeltas: { pointerUpdates: 1 },
        payload: { name: "current", index: current, role: "primary" },
      })
    }

    const closingSlot = slots[current]
    const prevVal = closingSlot?.kind === "occupied" ? closingSlot.element.value : 0
    slots[current] = { kind: "occupied", element: tempElement }
    writes += 1
    cycleClosingWrites += 1
    yield context.record({
      type: "element.write",
      locationKey: "cycle.restore-temporary",
      metricDeltas: {
        writes: 1,
        finalizedElements: 1,
      },
      payload: {
        index: current,
        previousValue: prevVal,
        nextValue: tempElement.value,
        itemId: tempElement.id,
        initialIndex: tempElement.initialIndex,
      },
    })

    yield context.record({
      type: "rotation.cycle.closed",
      locationKey: "cycle.complete",
      metricDeltas: { completedCycles: 1 },
      payload: {
        cycleIndex,
        startIndex: start,
        closingWriteIndex: current,
      },
    })
  }

  return {
    gcd: g,
    cyclesCount: g,
    cycleLength: decomp.cycleLength,
    gcdRemainderOperations: gcdTrace.remainderOperations,
    completedCycles: g,
    reads,
    writes,
    tempAssignments,
    internalMovements,
    cycleClosingWrites,
    cycleNextCalculations,
    cycleClosureChecks,
    currentIndexUpdates,
  }
}
