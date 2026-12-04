import type {
  ArrayItemState,
  ExecutionContextInterface,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  cloneArraySlot,
  type ArraySlot,
} from "../../../structures/arrays/array-storage"
import type { RemovedElementRecord } from "../../../structures/arrays/array-deletion-state"

export interface IndexedDeletionMetrics {
  removedElementRead: number
  shiftReads: number
  shiftWrites: number
  shifts: number
  slotClears: number
  lengthUpdates: number
  removedRecord: RemovedElementRecord
  nextLength: number
}

/**
 * Shared canonical left-shift deletion kernel adapted to typed ArraySlot records
 * with stable logical element IDs. Never uses Array.splice inside execution.
 */
export function* runIndexedDeletionKernel(
  workingSlots: ArraySlot[],
  length: number,
  index: number,
  mode: "index" | "first",
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, IndexedDeletionMetrics, void> {
  if (!Number.isInteger(index) || index < 0 || index >= length) {
    throw new RangeError(`Invalid deletion index: ${index} for length ${length}`)
  }

  const targetSlot = workingSlots[index]
  if (!targetSlot || targetSlot.kind !== "occupied") {
    throw new Error(`Expected occupied slot at deletion index [${index}].`)
  }

  const removedElem: ArrayItemState = { ...targetSlot.element }

  yield context.record({
    type: "pointer.move",
    locationKey: "remove.capture",
    payload: {
      name: "p",
      index,
      role: "primary",
    },
    explanation: {
      key: "pointer.move",
      summary: `Focus target deletion slot p = [${index}].`,
    },
  })

  yield context.record({
    type: "element.read",
    locationKey: "remove.capture",
    metricDeltas: { reads: 1, removedElementReads: 1 },
    payload: {
      index,
      value: removedElem.value,
    },
    explanation: {
      key: "element.read",
      summary: `Read removed element A[${index}] = ${removedElem.value} (${removedElem.id}).`,
    },
  })

  const removedEvent = context.record({
    type: "deletion.element.removed",
    locationKey: "remove.capture",
    metricDeltas: { removedElements: 1 },
    payload: {
      index,
      element: removedElem,
      mode,
      removedCount: 1,
    },
  })
  yield removedEvent

  const removedRecord: RemovedElementRecord = {
    element: removedElem,
    originalIndex: index,
    removedAtStep: removedEvent.stepIndex,
  }

  let shiftReads = 0
  let shiftWrites = 0
  let shifts = 0

  for (let i = index; i < length - 1; i++) {
    context.checkCancelled()
    const srcIdx = i + 1
    const srcSlot = workingSlots[srcIdx]
    if (!srcSlot || srcSlot.kind !== "occupied") {
      throw new Error(`Expected occupied slot at source index [${srcIdx}].`)
    }
    const srcElem: ArrayItemState = { ...srcSlot.element }

    yield context.record({
      type: "pointer.move",
      locationKey: "shift.read",
      payload: {
        name: "i",
        index: srcIdx,
        role: "primary",
      },
      explanation: {
        key: "pointer.move",
        summary: `Prepare left shift A[${i}] <- A[${srcIdx}].`,
      },
    })

    shiftReads += 1
    yield context.record({
      type: "element.read",
      locationKey: "shift.read",
      metricDeltas: { reads: 1, shiftReads: 1 },
      payload: {
        index: srcIdx,
        value: srcElem.value,
      },
      explanation: {
        key: "element.read",
        summary: `Read A[${srcIdx}] = ${srcElem.value} before copying left to A[${i}].`,
      },
    })

    const prevDestSlot = workingSlots[i]
    const prevDestVal =
      prevDestSlot && prevDestSlot.kind === "occupied"
        ? prevDestSlot.element.value
        : 0

    workingSlots[i] = cloneArraySlot(srcSlot)
    shiftWrites += 1

    yield context.record({
      type: "element.write",
      locationKey: "shift.write",
      metricDeltas: { writes: 1, shiftWrites: 1 },
      payload: {
        index: i,
        previousValue: prevDestVal,
        nextValue: srcElem.value,
        itemId: srcElem.id,
        initialIndex: srcElem.initialIndex,
      },
      explanation: {
        key: "element.write",
        summary: `Write A[${i}] <- ${srcElem.value} (retaining identity ${srcElem.id}).`,
      },
    })

    shifts += 1
    yield context.record({
      type: "element.shifted",
      locationKey: "shift.write",
      metricDeltas: { shifts: 1 },
      payload: {
        fromIndex: srcIdx,
        toIndex: i,
        value: srcElem.value,
        element: srcElem,
        remainingShifts: length - 2 - i,
      },
      explanation: {
        key: "element.shifted",
        summary: `Copy element ${srcElem.value} left from [${srcIdx}] into [${i}].`,
      },
    })
  }

  const clearIdx = length - 1
  const oldTail = workingSlots[clearIdx]
  const prevTailValue =
    oldTail && oldTail.kind === "occupied" ? oldTail.element.value : null
  const prevTailId =
    oldTail && oldTail.kind === "occupied" ? oldTail.element.id : null
  workingSlots[clearIdx] = { kind: "empty" }

  yield context.record({
    type: "slot.cleared",
    locationKey: "clear.slot",
    metricDeltas: { slotClears: 1 },
    payload: {
      index: clearIdx,
      previousValue: prevTailValue,
      previousId: prevTailId,
      remainingToClear: 0,
    },
    explanation: {
      key: "slot.cleared",
      summary: `Clear former final occupied slot A[${clearIdx}] to EMPTY.`,
    },
  })

  const nextLength = length - 1
  yield context.record({
    type: "array.length.updated",
    locationKey: "update.length",
    metricDeltas: { lengthUpdates: 1 },
    payload: {
      previousLength: length,
      nextLength,
      capacity: workingSlots.length,
    },
  })

  return {
    removedElementRead: 1,
    shiftReads,
    shiftWrites,
    shifts,
    slotClears: 1,
    lengthUpdates: 1,
    removedRecord,
    nextLength,
  }
}

export interface DeletionShiftComparisonStep {
  stepNumber: number
  direction: "left-to-right" | "right-to-left"
  operation: string
  slots: (number | null)[]
  note: string
}

export interface IncorrectDeletionShiftDemoResult {
  original: (number | null)[]
  deletionIndex: number
  correctSteps: DeletionShiftComparisonStep[]
  incorrectSteps: DeletionShiftComparisonStep[]
  correctFinal: (number | null)[]
  incorrectFinal: (number | null)[]
  overwrittenValues: number[]
}

/**
 * Isolated educational comparison contrasting canonical left-to-right deletion
 * shifting (A[i] <- A[i+1]) against buggy backward shifting (A[i] <- A[i+1] from n-2 down to p).
 * Never invoked inside the production deletion kernel.
 */
export function incorrectRightToLeftShiftDemo(
  values: readonly number[],
  deletionIndex: number,
): IncorrectDeletionShiftDemoResult {
  const n = values.length
  const safeP = n === 0 ? 0 : Math.max(0, Math.min(n - 1, Math.trunc(deletionIndex)))
  const baseSlots: (number | null)[] = [...values]

  // 1. Canonical left-to-right copy loop
  const correctSlots = [...baseSlots]
  const correctSteps: DeletionShiftComparisonStep[] = []
  let cStep = 1
  if (n > 0) {
    for (let i = safeP; i < n - 1; i++) {
      correctSlots[i] = correctSlots[i + 1]!
      correctSteps.push({
        stepNumber: cStep++,
        direction: "left-to-right",
        operation: `A[${i}] = A[${i + 1}]`,
        slots: [...correctSlots],
        note: `Copied ${correctSlots[i]} leftward into [ ${i} ] after reading target.`,
      })
    }
    correctSlots[n - 1] = null
    correctSteps.push({
      stepNumber: cStep,
      direction: "left-to-right",
      operation: `A[${n - 1}] = EMPTY`,
      slots: [...correctSlots],
      note: `Cleared trailing slot [${n - 1}]; remaining elements preserved in order.`,
    })
  }

  // 2. Buggy right-to-left loop (educational counterexample from Section 12)
  const buggySlots = [...baseSlots]
  const incorrectSteps: DeletionShiftComparisonStep[] = []
  const overwrittenValues: number[] = []
  let bStep = 1
  if (n > 0) {
    for (let i = n - 2; i >= safeP; i--) {
      const destBefore = buggySlots[i]
      const srcVal = buggySlots[i + 1]
      if (
        i > safeP &&
        destBefore !== null &&
        destBefore !== undefined &&
        srcVal !== destBefore
      ) {
        overwrittenValues.push(destBefore)
      }
      buggySlots[i] = srcVal!
      incorrectSteps.push({
        stepNumber: bStep++,
        direction: "right-to-left",
        operation: `A[${i}] = A[${i + 1}]`,
        slots: [...buggySlots],
        note:
          i > safeP
            ? `Overwrote uncopied ${destBefore} at [${i}] with ${srcVal} (propagates tail)!`
            : `Overwrote [${i}] with ${srcVal}, losing intermediate suffix elements.`,
      })
    }
    buggySlots[n - 1] = null
    incorrectSteps.push({
      stepNumber: bStep,
      direction: "right-to-left",
      operation: `A[${n - 1}] = EMPTY`,
      slots: [...buggySlots],
      note: `Cleared [${n - 1}], leaving repeated tail copies in suffix.`,
    })
  }

  return {
    original: baseSlots,
    deletionIndex: safeP,
    correctSteps,
    incorrectSteps,
    correctFinal: correctSlots,
    incorrectFinal: buggySlots,
    overwrittenValues,
  }
}

export function referenceDeletionOracle(
  values: readonly number[],
  operation:
    | { kind: "index"; index: number }
    | { kind: "value"; value: number; occurrence: "first" | "all" },
): {
  status: "deleted" | "not-found"
  values: number[]
  removedValues: number[]
  removedIndices: number[]
} {
  if (operation.kind === "index") {
    const out = [...values]
    const [removed] = out.splice(operation.index, 1)
    return {
      status: "deleted",
      values: out,
      removedValues: removed === undefined ? [] : [removed],
      removedIndices: removed === undefined ? [] : [operation.index],
    }
  }
  if (operation.occurrence === "first") {
    const idx = values.indexOf(operation.value)
    if (idx === -1) {
      return {
        status: "not-found",
        values: [...values],
        removedValues: [],
        removedIndices: [],
      }
    }
    const out = [...values]
    out.splice(idx, 1)
    return {
      status: "deleted",
      values: out,
      removedValues: [operation.value],
      removedIndices: [idx],
    }
  }

  const removedIndices: number[] = []
  const removedValues: number[] = []
  const out = values.filter((val, idx) => {
    if (val === operation.value) {
      removedIndices.push(idx)
      removedValues.push(val)
      return false
    }
    return true
  })

  return {
    status: removedIndices.length > 0 ? "deleted" : "not-found",
    values: out,
    removedValues,
    removedIndices,
  }
}
