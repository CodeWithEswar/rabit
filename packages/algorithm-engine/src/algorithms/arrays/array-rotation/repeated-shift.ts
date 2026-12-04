import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { RotationDirection } from "../../../structures/arrays/array-rotation-state"
import type { ArraySlot } from "../../../structures/arrays/array-storage"

export interface RepeatedShiftRotationResult {
  reads: number
  writes: number
  tempAssignments: number
  completedShifts: number
  internalMovements: number
  wraparoundWrites: number
}

export function* runRepeatedShiftRotation(params: {
  slots: ArraySlot[]
  logicalLength: number
  normalizedDistance: number
  direction: RotationDirection
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, RepeatedShiftRotationResult, void> {
  const { slots, logicalLength: n, normalizedDistance: k, direction, context } =
    params

  let reads = 0
  let writes = 0
  let tempAssignments = 0
  let internalMovements = 0
  let wraparoundWrites = 0

  for (let shiftNumber = 1; shiftNumber <= k; shiftNumber++) {
    yield context.record({
      type: "rotation.shift.started",
      locationKey: "shift.capture",
      payload: {
        shiftNumber,
        totalShifts: k,
        direction,
      },
    })

    const captureIndex = direction === "left" ? 0 : n - 1
    const captureSlot = slots[captureIndex]
    if (captureSlot?.kind !== "occupied") {
      throw new Error(`Expected occupied slot at [${captureIndex}].`)
    }
    const tempElement = { ...captureSlot.element }

    reads += 1
    yield context.record({
      type: "element.read",
      locationKey: "shift.capture",
      metricDeltas: { reads: 1 },
      payload: {
        index: captureIndex,
        value: tempElement.value,
      },
    })

    tempAssignments += 1
    yield context.record({
      type: "variable.set",
      locationKey: "shift.capture",
      metricDeltas: { tempAssignments: 1 },
      payload: {
        name: "temp",
        value: tempElement.value,
        scope: "local",
      },
    })

    if (direction === "left") {
      for (let i = 0; i < n - 1; i++) {
        const srcSlot = slots[i + 1]
        const dstSlot = slots[i]
        if (srcSlot?.kind !== "occupied" || dstSlot?.kind !== "occupied") {
          throw new Error(`Expected occupied slots at [${i}] and [${i + 1}].`)
        }
        const moved = { ...srcSlot.element }
        reads += 1
        yield context.record({
          type: "element.read",
          locationKey: "shift.move",
          metricDeltas: { reads: 1 },
          payload: {
            index: i + 1,
            value: moved.value,
          },
        })

        slots[i] = { kind: "occupied", element: moved }
        writes += 1
        internalMovements += 1
        yield context.record({
          type: "element.write",
          locationKey: "shift.move",
          metricDeltas: { writes: 1, internalMovements: 1 },
          payload: {
            index: i,
            previousValue: dstSlot.element.value,
            nextValue: moved.value,
            itemId: moved.id,
            initialIndex: moved.initialIndex,
          },
        })
      }

      const endSlot = slots[n - 1]
      const prevEndVal = endSlot?.kind === "occupied" ? endSlot.element.value : 0
      slots[n - 1] = { kind: "occupied", element: tempElement }
      writes += 1
      wraparoundWrites += 1
      yield context.record({
        type: "element.write",
        locationKey: "shift.wraparound",
        metricDeltas: { writes: 1, wraparoundWrites: 1 },
        payload: {
          index: n - 1,
          previousValue: prevEndVal,
          nextValue: tempElement.value,
          itemId: tempElement.id,
          initialIndex: tempElement.initialIndex,
        },
      })
    } else {
      for (let i = n - 1; i > 0; i--) {
        const srcSlot = slots[i - 1]
        const dstSlot = slots[i]
        if (srcSlot?.kind !== "occupied" || dstSlot?.kind !== "occupied") {
          throw new Error(`Expected occupied slots at [${i}] and [${i - 1}].`)
        }
        const moved = { ...srcSlot.element }
        reads += 1
        yield context.record({
          type: "element.read",
          locationKey: "shift.move",
          metricDeltas: { reads: 1 },
          payload: {
            index: i - 1,
            value: moved.value,
          },
        })

        slots[i] = { kind: "occupied", element: moved }
        writes += 1
        internalMovements += 1
        yield context.record({
          type: "element.write",
          locationKey: "shift.move",
          metricDeltas: { writes: 1, internalMovements: 1 },
          payload: {
            index: i,
            previousValue: dstSlot.element.value,
            nextValue: moved.value,
            itemId: moved.id,
            initialIndex: moved.initialIndex,
          },
        })
      }

      const startSlot = slots[0]
      const prevStartVal =
        startSlot?.kind === "occupied" ? startSlot.element.value : 0
      slots[0] = { kind: "occupied", element: tempElement }
      writes += 1
      wraparoundWrites += 1
      yield context.record({
        type: "element.write",
        locationKey: "shift.wraparound",
        metricDeltas: { writes: 1, wraparoundWrites: 1 },
        payload: {
          index: 0,
          previousValue: prevStartVal,
          nextValue: tempElement.value,
          itemId: tempElement.id,
          initialIndex: tempElement.initialIndex,
        },
      })
    }

    yield context.record({
      type: "rotation.shift.completed",
      locationKey: "shift.wraparound",
      metricDeltas: { shifts: 1 },
      payload: {
        shiftNumber,
        totalShifts: k,
      },
    })
  }

  return {
    reads,
    writes,
    tempAssignments,
    completedShifts: k,
    internalMovements,
    wraparoundWrites,
  }
}
