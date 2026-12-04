import type {
  ArrayItemState,
  ExecutionContextInterface,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  cloneArraySlot,
  createEmptySlots,
  createOccupiedStorage,
  slotsToLogicalArray,
  type ArraySlot,
} from "../../../structures/arrays/array-storage"
import type { InsertionResult } from "../../../structures/arrays/array-insertion-state"
import { evaluateCapacityForInsertion } from "./capacity-policy"
import { arrayInsertionInputSchema, type ArrayInsertionInput } from "./schema"

export function* executeArrayInsertion(
  rawInput: ArrayInsertionInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const parsed = arrayInsertionInputSchema.parse(rawInput)
  const values = [...parsed.values]
  const n = values.length
  let capacity = parsed.capacity
  const originalCapacity = parsed.capacity
  const insertionIndex = parsed.insertionIndex
  const insertionValue = parsed.insertionValue
  const storageMode = parsed.storageMode

  let workingSlots: ArraySlot[] = createOccupiedStorage(values, capacity, "el")
  const incomingElement: ArrayItemState = {
    id: `el-insert-${n}`,
    value: insertionValue,
    initialIndex: insertionIndex,
  }

  let totalReads = 0
  let totalWrites = 0
  let totalShifts = 0
  let relocationCopies = 0
  let allocationCount = 0

  yield context.record({
    type: "execution.started",
    locationKey: "validate.index",
    payload: {
      inputSummary: `[${values.join(", ")}] | cap=${capacity} | insert ${insertionValue} @ [${insertionIndex}] (${storageMode})`,
      elementCount: n,
    },
    explanation: {
      key: "execution.started",
      summary: `Validated insertion of ${insertionValue} at index [${insertionIndex}] (n=${n}, C=${capacity}, ${storageMode}).`,
    },
  })

  yield context.record({
    type: "insertion.initialized",
    locationKey: "validate.index",
    metricDeltas: { peakStorageSlots: capacity },
    payload: {
      values: [...values],
      originalLength: n,
      capacity,
      insertionIndex,
      insertionValue,
      incomingElement,
      storageMode,
    },
  })

  const decision = evaluateCapacityForInsertion(n, capacity, storageMode)

  yield context.record({
    type: "capacity.checked",
    locationKey: "check.capacity",
    metricDeltas: { capacityChecks: 1 },
    payload: {
      logicalLength: n,
      capacity,
      storageMode,
      fits: decision.fitsDirectly,
      needsExpansion: decision.needsExpansion,
      exceeded: !decision.canInsert,
    },
  })

  if (!decision.canInsert) {
    const failedResult: InsertionResult = {
      status: "capacity-exceeded",
      reason: decision.reason ?? "Insufficient capacity.",
      updatedArray: [...values],
      logicalLength: n,
      capacity,
      attemptedIndex: insertionIndex,
      attemptedValue: insertionValue,
      originalLength: n,
      originalCapacity,
      storageMode,
    }

    yield context.record({
      type: "insertion.result",
      locationKey: "check.capacity",
      payload: { result: failedResult },
    })

    yield context.record({
      type: "execution.completed",
      locationKey: "check.capacity",
      payload: {
        summary: `Capacity exceeded: array remained unchanged at [${values.join(", ")}].`,
        completedIndices: Array.from({ length: n }, (_, idx) => idx),
      },
    })
    return
  }

  // Dynamic capacity expansion stage
  if (decision.needsExpansion) {
    const newCapacity = decision.targetCapacity
    allocationCount += 1

    yield context.record({
      type: "memory.allocated",
      locationKey: "allocate.storage",
      metricDeltas: {
        allocationCount: 1,
        allocatedSlotCount: newCapacity,
        capacityUpdates: 1,
        peakStorageSlots: capacity + newCapacity,
      },
      payload: {
        oldCapacity: capacity,
        newCapacity,
        growthFactor: decision.growthFactor,
      },
    })

    const nextSlots = createEmptySlots(newCapacity)
    for (let k = 0; k < n; k++) {
      const slot = workingSlots[k]
      if (slot && slot.kind === "occupied") {
        totalReads += 1
        yield context.record({
          type: "element.read",
          locationKey: "copy.element",
          metricDeltas: { reads: 1 },
          payload: {
            index: k,
            value: slot.element.value,
          },
          explanation: {
            key: "element.read",
            summary: `Read OldStorage[${k}] = ${slot.element.value} for relocation.`,
          },
        })

        nextSlots[k] = cloneArraySlot(slot)
        relocationCopies += 1
        totalWrites += 1

        yield context.record({
          type: "element.relocated",
          locationKey: "copy.element",
          metricDeltas: {
            relocationCopies: 1,
            writes: 1,
          },
          payload: {
            sourceIndex: k,
            destinationIndex: k,
            element: { ...slot.element },
          },
        })
      }
    }

    workingSlots = nextSlots
    const oldCap = capacity
    capacity = newCapacity

    yield context.record({
      type: "storage.committed",
      locationKey: "commit.storage",
      payload: {
        oldCapacity: oldCap,
        newCapacity: capacity,
        logicalLength: n,
      },
    })
  }

  // Canonical right-to-left copy shifting: i from n down to insertionIndex + 1
  for (let i = n; i > insertionIndex; i--) {
    const srcIdx = i - 1
    const srcSlot = workingSlots[srcIdx]
    if (!srcSlot || srcSlot.kind !== "occupied") {
      throw new Error(`Expected occupied slot at index ${srcIdx}.`)
    }
    const val = srcSlot.element.value
    const elemSnapshot: ArrayItemState = { ...srcSlot.element }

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
        summary: `Prepare shift A[${i}] <- A[${srcIdx}].`,
      },
    })

    totalReads += 1
    yield context.record({
      type: "element.read",
      locationKey: "shift.read",
      metricDeltas: { reads: 1 },
      payload: {
        index: srcIdx,
        value: val,
      },
      explanation: {
        key: "element.read",
        summary: `Read A[${srcIdx}] = ${val} before copying to A[${i}].`,
      },
    })

    const prevDestSlot = workingSlots[i]
    const prevDestVal =
      prevDestSlot && prevDestSlot.kind === "occupied"
        ? prevDestSlot.element.value
        : 0
    workingSlots[i] = cloneArraySlot(srcSlot)
    totalWrites += 1

    yield context.record({
      type: "element.write",
      locationKey: "shift.write",
      metricDeltas: { writes: 1 },
      payload: {
        index: i,
        previousValue: prevDestVal,
        nextValue: val,
        itemId: elemSnapshot.id,
        initialIndex: elemSnapshot.initialIndex,
      },
      explanation: {
        key: "element.write",
        summary: `Write A[${i}] <- ${val} (retaining identity ${elemSnapshot.id}).`,
      },
    })

    totalShifts += 1
    yield context.record({
      type: "element.shifted",
      locationKey: "shift.write",
      metricDeltas: { shifts: 1 },
      payload: {
        fromIndex: srcIdx,
        toIndex: i,
        value: val,
        element: elemSnapshot,
        remainingShifts: i - 1 - insertionIndex,
      },
    })
  }

  // Write incoming value at target index (1 element write, 1 insertion)
  workingSlots[insertionIndex] = {
    kind: "occupied",
    element: { ...incomingElement },
  }
  totalWrites += 1

  yield context.record({
    type: "insertion.value.written",
    locationKey: "insert.value",
    metricDeltas: { writes: 1, insertions: 1 },
    payload: {
      index: insertionIndex,
      element: { ...incomingElement },
    },
  })

  const newLength = n + 1
  yield context.record({
    type: "array.length.updated",
    locationKey: "update.length",
    metricDeltas: { lengthUpdates: 1 },
    payload: {
      previousLength: n,
      nextLength: newLength,
      capacity,
    },
  })

  const updatedArray = slotsToLogicalArray(workingSlots, newLength)
  const successResult: InsertionResult = {
    status: "inserted",
    updatedArray,
    logicalLength: newLength,
    capacity,
    insertedIndex: insertionIndex,
    insertedValue: insertionValue,
    originalLength: n,
    originalCapacity,
    totalShifts,
    totalReads,
    totalWrites,
    relocationCopies,
    allocationCount,
  }

  yield context.record({
    type: "insertion.result",
    locationKey: "return.result",
    payload: { result: successResult },
  })

  yield context.record({
    type: "execution.completed",
    locationKey: "return.result",
    payload: {
      summary: `Inserted ${insertionValue} at [${insertionIndex}]; result [${updatedArray.join(", ")}] (len=${newLength}/${capacity}).`,
      completedIndices: Array.from({ length: newLength }, (_, idx) => idx),
    },
  })
}
