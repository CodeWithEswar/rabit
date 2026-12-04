import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import {
  cloneArraySlot,
  cloneArraySlots,
  createEmptySlots,
  createOccupiedStorage,
  findDuplicateIdentityIndices,
  slotsToItems,
  slotsToNullableItems,
  type ArrayStorageMode,
} from "./array-storage"
import type {
  ArrayInsertionVisualizationState,
  RelocationState,
} from "./array-insertion-state"

export function createInitialArrayInsertionState(params: {
  values: readonly number[]
  capacity: number
  insertionIndex: number
  insertionValue: number
  storageMode: ArrayStorageMode
}): ArrayInsertionVisualizationState {
  const storage = createOccupiedStorage(params.values, params.capacity, "el")
  return {
    storage,
    originalValues: [...params.values],
    originalLength: params.values.length,
    logicalLength: params.values.length,
    pendingLogicalLength: params.values.length,
    capacity: params.capacity,
    originalCapacity: params.capacity,
    insertionIndex: params.insertionIndex,
    insertionValue: params.insertionValue,
    incomingElement: {
      id: `el-insert-${params.values.length}`,
      value: params.insertionValue,
      initialIndex: params.insertionIndex,
    },
    incomingPlaced: false,
    storageMode: params.storageMode,
    sourceIndex: null,
    destinationIndex: null,
    lastShiftedSourceIndex: null,
    lastShiftedDestIndex: null,
    shiftedIndices: [],
    duplicateSlotIndices: [],
    phase: "INITIALIZATION",
    relocation: null,
    lastOperationDetails: {
      phase: "INITIALIZATION",
      label: "Array storage initialized",
      formula: `n = ${params.values.length}, C = ${params.capacity}`,
      detail: `Ready to insert ${params.insertionValue} at index [${params.insertionIndex}] (${params.storageMode} capacity).`,
      value: params.insertionValue,
    },
    history: [],
    result: null,
  }
}

function cloneRelocationState(
  rel: RelocationState | null,
): RelocationState | null {
  if (!rel) return null
  return {
    ...rel,
    oldSlots: cloneArraySlots(rel.oldSlots),
    newSlots: cloneArraySlots(rel.newSlots),
    copiedIndices: [...rel.copiedIndices],
  }
}

export function cloneArrayInsertionState(
  ins: ArrayInsertionVisualizationState | null,
): ArrayInsertionVisualizationState | null {
  if (!ins) return null
  return {
    ...ins,
    storage: cloneArraySlots(ins.storage),
    originalValues: [...ins.originalValues],
    incomingElement: { ...ins.incomingElement },
    shiftedIndices: [...ins.shiftedIndices],
    duplicateSlotIndices: [...ins.duplicateSlotIndices],
    relocation: cloneRelocationState(ins.relocation),
    lastOperationDetails: ins.lastOperationDetails
      ? { ...ins.lastOperationDetails }
      : null,
    history: ins.history.map((h) => ({ ...h })),
    result: ins.result
      ? {
          ...ins.result,
          updatedArray: [...ins.result.updatedArray],
        }
      : null,
  }
}

function syncVisualSlotsFromInsertion(
  state: UniversalVisualizationState,
  ins: ArrayInsertionVisualizationState,
) {
  state.items = slotsToItems(ins.storage, ins.logicalLength)
  state.slots = slotsToNullableItems(ins.storage)
  state.insertionIndex = ins.insertionIndex
  ins.duplicateSlotIndices = findDuplicateIdentityIndices(ins.storage)
}

export function reduceArrayInsertionEvent(
  state: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const ins = state.arrayInsertionState
  if (!ins) return false

  switch (event.type) {
    case "insertion.initialized": {
      ins.phase = "INITIALIZATION"
      ins.originalValues = [...event.payload.values]
      ins.originalLength = event.payload.originalLength
      ins.logicalLength = event.payload.originalLength
      ins.pendingLogicalLength = event.payload.originalLength
      ins.capacity = event.payload.capacity
      ins.originalCapacity = event.payload.capacity
      ins.insertionIndex = event.payload.insertionIndex
      ins.insertionValue = event.payload.insertionValue
      ins.incomingElement = { ...event.payload.incomingElement }
      ins.incomingPlaced = false
      ins.storageMode = event.payload.storageMode
      ins.storage = createOccupiedStorage(
        event.payload.values,
        event.payload.capacity,
        "el",
      )
      ins.shiftedIndices = []
      ins.relocation = null
      ins.lastOperationDetails = {
        phase: "INITIALIZATION",
        label: "Initialization",
        formula: `n = ${ins.originalLength}, C = ${ins.capacity}, p = ${ins.insertionIndex}`,
        detail: `Configured ${ins.storageMode}-capacity array of length ${ins.originalLength}/${ins.capacity} to insert ${ins.insertionValue} at index ${ins.insertionIndex}.`,
        value: ins.insertionValue,
      }
      ins.history.push({
        stepIndex: event.stepIndex,
        phase: "INITIALIZATION",
        source: "—",
        destination: `[${ins.insertionIndex}]`,
        value: String(ins.insertionValue),
        operation: "init",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromInsertion(state, ins)
      return true
    }

    case "capacity.checked": {
      ins.phase = event.payload.exceeded ? "CAPACITY_EXCEEDED" : "CAPACITY_CHECK"
      ins.lastOperationDetails = {
        phase: ins.phase,
        label: "Capacity check",
        formula: `n < C -> ${event.payload.logicalLength} < ${event.payload.capacity} (${event.payload.fits ? "true" : "false"})`,
        detail: event.explanation.summary,
      }
      ins.history.push({
        stepIndex: event.stepIndex,
        phase: ins.phase,
        source: `n=${event.payload.logicalLength}`,
        destination: `C=${event.payload.capacity}`,
        value: event.payload.fits
          ? "spare"
          : event.payload.needsExpansion
            ? "expand"
            : "full",
        operation: "capacity.check",
        explanation: event.explanation.summary,
      })
      return true
    }

    case "memory.allocated": {
      ins.phase = "ALLOCATING"
      const newSlots = createEmptySlots(event.payload.newCapacity)
      ins.relocation = {
        oldCapacity: event.payload.oldCapacity,
        newCapacity: event.payload.newCapacity,
        growthFactor: event.payload.growthFactor,
        oldSlots: cloneArraySlots(ins.storage),
        newSlots,
        copiedCount: 0,
        totalToCopy: ins.logicalLength,
        activeSourceIndex: null,
        activeDestIndex: null,
        copiedIndices: [],
        committed: false,
      }
      ins.lastOperationDetails = {
        phase: "ALLOCATING",
        label: "Allocate storage",
        formula: `newC = min(256, max(1, 2 × ${event.payload.oldCapacity})) = ${event.payload.newCapacity}`,
        detail: `Allocated ${event.payload.newCapacity} empty storage slots (growth ×${event.payload.growthFactor}).`,
      }
      ins.history.push({
        stepIndex: event.stepIndex,
        phase: "ALLOCATING",
        source: `C=${event.payload.oldCapacity}`,
        destination: `C'=${event.payload.newCapacity}`,
        value: `${event.payload.newCapacity} slots`,
        operation: "allocate",
        explanation: event.explanation.summary,
      })
      return true
    }

    case "element.relocated": {
      ins.phase = "RELOCATING"
      if (ins.relocation) {
        const idx = event.payload.destinationIndex
        const srcIdx = event.payload.sourceIndex
        ins.relocation.activeSourceIndex = srcIdx
        ins.relocation.activeDestIndex = idx
        ins.relocation.newSlots[idx] = {
          kind: "occupied",
          element: { ...event.payload.element },
        }
        if (!ins.relocation.copiedIndices.includes(idx)) {
          ins.relocation.copiedIndices.push(idx)
        }
        ins.relocation.copiedCount = ins.relocation.copiedIndices.length
      }
      ins.sourceIndex = event.payload.sourceIndex
      ins.destinationIndex = event.payload.destinationIndex
      state.writingIndex = event.payload.destinationIndex
      state.activeIndices = [event.payload.destinationIndex]
      ins.lastOperationDetails = {
        phase: "RELOCATING",
        label: "Relocate element",
        formula: `NewStorage[${event.payload.destinationIndex}] <- OldStorage[${event.payload.sourceIndex}]`,
        detail: `Copied element ${event.payload.element.value} to newly allocated slot [${event.payload.destinationIndex}].`,
        sourceIndex: event.payload.sourceIndex,
        destinationIndex: event.payload.destinationIndex,
        value: event.payload.element.value,
      }
      ins.history.push({
        stepIndex: event.stepIndex,
        phase: "RELOCATING",
        source: `Old[${event.payload.sourceIndex}]`,
        destination: `New[${event.payload.destinationIndex}]`,
        value: String(event.payload.element.value),
        operation: "relocate",
        explanation: event.explanation.summary,
      })
      return true
    }

    case "storage.committed": {
      ins.phase = "STORAGE_COMMIT"
      if (ins.relocation) {
        ins.storage = cloneArraySlots(ins.relocation.newSlots)
        ins.capacity = ins.relocation.newCapacity
        ins.relocation.committed = true
        ins.relocation.activeSourceIndex = null
        ins.relocation.activeDestIndex = null
      }
      ins.sourceIndex = null
      ins.destinationIndex = null
      state.readingIndex = null
      state.writingIndex = null
      ins.lastOperationDetails = {
        phase: "STORAGE_COMMIT",
        label: "Commit new storage",
        formula: `storage <- newStorage (C = ${ins.capacity})`,
        detail: `Switched active storage reference to capacity ${ins.capacity} buffer and released old buffer.`,
      }
      ins.history.push({
        stepIndex: event.stepIndex,
        phase: "STORAGE_COMMIT",
        source: "OldBuffer",
        destination: `C=${ins.capacity}`,
        value: `${ins.logicalLength} items`,
        operation: "commit",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromInsertion(state, ins)
      return true
    }

    case "element.shifted": {
      ins.phase = "SHIFTING"
      const src = event.payload.fromIndex
      const dst = event.payload.toIndex
      const srcSlot = ins.storage[src]
      if (srcSlot && srcSlot.kind === "occupied") {
        ins.storage[dst] = cloneArraySlot(srcSlot)
      }
      ins.sourceIndex = src
      ins.destinationIndex = dst
      ins.lastShiftedSourceIndex = src
      ins.lastShiftedDestIndex = dst
      if (!ins.shiftedIndices.includes(dst)) {
        ins.shiftedIndices.push(dst)
      }
      ins.lastOperationDetails = {
        phase: "SHIFTING",
        label: "Copy-shift element right",
        formula: `A[${dst}] <- A[${src}]`,
        detail: `Shifted value ${event.payload.value} from [${src}] to [${dst}] (${event.payload.remainingShifts} shift(s) remaining).`,
        sourceIndex: src,
        destinationIndex: dst,
        value: event.payload.value,
      }
      ins.history.push({
        stepIndex: event.stepIndex,
        phase: "SHIFTING",
        source: `[${src}]`,
        destination: `[${dst}]`,
        value: String(event.payload.value),
        operation: "shift",
        explanation: event.explanation.summary,
      })
      state.activeShiftIndices = [src, dst]
      syncVisualSlotsFromInsertion(state, ins)
      return true
    }

    case "insertion.value.written": {
      ins.phase = "INSERTING"
      const idx = event.payload.index
      ins.storage[idx] = {
        kind: "occupied",
        element: { ...event.payload.element },
      }
      ins.incomingPlaced = true
      ins.pendingLogicalLength = Math.max(ins.logicalLength + 1, idx + 1)
      ins.sourceIndex = null
      ins.destinationIndex = idx
      state.activeShiftIndices = null
      state.readingIndex = null
      state.writingIndex = idx
      state.activeIndices = [idx]
      ins.lastOperationDetails = {
        phase: "INSERTING",
        label: "Write incoming value",
        formula: `A[${idx}] <- ${event.payload.element.value}`,
        detail: `Placed incoming element ${event.payload.element.value} into target slot [${idx}].`,
        sourceIndex: null,
        destinationIndex: idx,
        value: event.payload.element.value,
      }
      ins.history.push({
        stepIndex: event.stepIndex,
        phase: "INSERTING",
        source: "new",
        destination: `[${idx}]`,
        value: String(event.payload.element.value),
        operation: "insert.write",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromInsertion(state, ins)
      return true
    }

    case "array.length.updated": {
      ins.phase = "LENGTH_UPDATE"
      ins.logicalLength = event.payload.nextLength
      ins.pendingLogicalLength = event.payload.nextLength
      state.writingIndex = null
      ins.lastOperationDetails = {
        phase: "LENGTH_UPDATE",
        label: "Commit logical length",
        formula: `length = ${event.payload.previousLength} + 1 = ${event.payload.nextLength}`,
        detail: `Updated committed logical length to ${event.payload.nextLength} within capacity ${ins.capacity}.`,
      }
      ins.history.push({
        stepIndex: event.stepIndex,
        phase: "LENGTH_UPDATE",
        source: `n=${event.payload.previousLength}`,
        destination: `n=${event.payload.nextLength}`,
        value: `+1`,
        operation: "length.update",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromInsertion(state, ins)
      return true
    }

    case "insertion.result": {
      ins.result = {
        ...event.payload.result,
        updatedArray: [...event.payload.result.updatedArray],
      }
      ins.phase =
        event.payload.result.status === "capacity-exceeded"
          ? "CAPACITY_EXCEEDED"
          : "COMPLETED"
      ins.sourceIndex = null
      ins.destinationIndex = null
      state.readingIndex = null
      state.writingIndex = null
      state.activeShiftIndices = null
      state.completedIndices = Array.from(
        { length: ins.logicalLength },
        (_, i) => i,
      )
      ins.lastOperationDetails = {
        phase: ins.phase,
        label:
          ins.phase === "CAPACITY_EXCEEDED"
            ? "Capacity exceeded"
            : "Insertion complete",
        formula:
          event.payload.result.status === "capacity-exceeded"
            ? `n == C (${ins.logicalLength} == ${ins.capacity})`
            : `[${event.payload.result.updatedArray.join(", ")}]`,
        detail: event.explanation.summary,
      }
      ins.history.push({
        stepIndex: event.stepIndex,
        phase: ins.phase,
        source: "—",
        destination:
          event.payload.result.status === "inserted"
            ? `n=${event.payload.result.logicalLength}`
            : `unchanged`,
        value:
          event.payload.result.status === "inserted"
            ? String(event.payload.result.insertedValue)
            : "overflow",
        operation: "result",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromInsertion(state, ins)
      return true
    }

    default:
      return false
  }
}

export function syncArrayInsertionSharedEvent(
  state: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const ins = state.arrayInsertionState
  if (!ins) return

  if (event.type === "pointer.move") {
    if (event.payload.name === "i" || event.payload.name === "src") {
      ins.sourceIndex = event.payload.index
    } else if (event.payload.name === "dst") {
      ins.destinationIndex = event.payload.index
    }
  } else if (event.type === "element.read") {
    ins.sourceIndex = event.payload.index
    if (ins.relocation && !ins.relocation.committed) {
      ins.relocation.activeSourceIndex = event.payload.index
    }
    ins.lastOperationDetails = {
      phase: ins.phase,
      label: "Read source element",
      formula:
        ins.relocation && !ins.relocation.committed
          ? `read OldStorage[${event.payload.index}] = ${event.payload.value}`
          : `read A[${event.payload.index}] = ${event.payload.value}`,
      detail: `Read value ${event.payload.value} from source index [${event.payload.index}].`,
      sourceIndex: event.payload.index,
      destinationIndex: ins.destinationIndex,
      value: event.payload.value,
    }
  } else if (event.type === "element.write") {
    const idx = event.payload.index
    const existingItem = state.items.find(
      (it) => it.id === event.payload.itemId,
    ) ?? {
      id: event.payload.itemId ?? `el-${idx}`,
      value: event.payload.nextValue,
      initialIndex: event.payload.initialIndex ?? idx,
    }
    ins.storage[idx] = {
      kind: "occupied",
      element: {
        ...existingItem,
        value: event.payload.nextValue,
        initialIndex: event.payload.initialIndex ?? existingItem.initialIndex,
      },
    }
    ins.destinationIndex = idx
    syncVisualSlotsFromInsertion(state, ins)
  } else if (event.type === "execution.completed") {
    if (ins.phase !== "CAPACITY_EXCEEDED") {
      ins.phase = "COMPLETED"
    }
    ins.sourceIndex = null
    ins.destinationIndex = null
    syncVisualSlotsFromInsertion(state, ins)
  }
}
