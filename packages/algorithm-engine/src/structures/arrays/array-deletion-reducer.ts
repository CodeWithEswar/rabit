import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import {
  cloneArraySlots,
  createEmptySlots,
  createOccupiedStorage,
  findDuplicateIdentityIndices,
  slotsToItems,
  slotsToNullableItems,
  type ArrayStorageMode,
  type RelocationState,
  type ShrinkPolicy,
} from "./array-storage"
import type {
  ArrayDeletionVisualizationState,
  DeletionOperation,
} from "./array-deletion-state"

export function createInitialArrayDeletionState(params: {
  values: readonly number[]
  capacity: number
  operation: DeletionOperation
  storageMode: ArrayStorageMode
  shrinkPolicy: ShrinkPolicy
}): ArrayDeletionVisualizationState {
  const storage = createOccupiedStorage(params.values, params.capacity, "el")
  const n = params.values.length
  const opLabel =
    params.operation.kind === "index"
      ? `delete at index [${params.operation.index}]`
      : params.operation.occurrence === "first"
        ? `delete first occurrence of ${params.operation.value}`
        : `delete all occurrences of ${params.operation.value}`

  return {
    storage,
    originalValues: [...params.values],
    originalLength: n,
    logicalLength: n,
    pendingLogicalLength: n,
    capacity: params.capacity,
    originalCapacity: params.capacity,
    operation: { ...params.operation },
    storageMode: params.storageMode,
    shrinkPolicy: params.shrinkPolicy,
    phase: "INITIALIZATION",
    readIndex: null,
    writeIndex: null,
    sourceIndex: null,
    destinationIndex: null,
    activeSearchIndex: null,
    lastComparedValue: null,
    lastComparisonMatched: null,
    removedElements: [],
    retainedPrefixLength: 0,
    shiftedIndices: [],
    clearedIndices: [],
    duplicateSlotIndices: [],
    relocation: null,
    shrinkStatus: null,
    shrinkReason: null,
    lastOperationDetails: {
      phase: "INITIALIZATION",
      label: "Array storage initialized",
      formula: `n = ${n}, C = ${params.capacity}`,
      detail: `Ready to ${opLabel} (${params.storageMode} capacity, shrink ${params.shrinkPolicy}).`,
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

export function cloneArrayDeletionState(
  del: ArrayDeletionVisualizationState | null,
): ArrayDeletionVisualizationState | null {
  if (!del) return null
  return {
    ...del,
    storage: cloneArraySlots(del.storage),
    originalValues: [...del.originalValues],
    operation: { ...del.operation },
    removedElements: del.removedElements.map((rec) => ({
      ...rec,
      element: { ...rec.element },
    })),
    shiftedIndices: [...del.shiftedIndices],
    clearedIndices: [...del.clearedIndices],
    duplicateSlotIndices: [...del.duplicateSlotIndices],
    relocation: cloneRelocationState(del.relocation),
    lastOperationDetails: del.lastOperationDetails
      ? { ...del.lastOperationDetails }
      : null,
    history: del.history.map((h) => ({ ...h })),
    result: del.result
      ? {
          ...del.result,
          operation: { ...del.result.operation },
          updatedArray: [...del.result.updatedArray],
          removedElements: del.result.removedElements.map((rec) => ({
            ...rec,
            element: { ...rec.element },
          })),
          removedValues: [...del.result.removedValues],
          originalRemovedIndices: [...del.result.originalRemovedIndices],
        }
      : null,
  }
}

function syncVisualSlotsFromDeletion(
  state: UniversalVisualizationState,
  del: ArrayDeletionVisualizationState,
) {
  state.items = slotsToItems(del.storage, del.logicalLength)
  state.slots = slotsToNullableItems(del.storage)
  del.duplicateSlotIndices = findDuplicateIdentityIndices(del.storage)
}

export function reduceArrayDeletionEvent(
  state: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const del = state.arrayDeletionState
  if (!del) return false

  switch (event.type) {
    case "deletion.initialized": {
      del.phase = "INITIALIZATION"
      del.originalValues = [...event.payload.values]
      del.originalLength = event.payload.originalLength
      del.logicalLength = event.payload.originalLength
      del.pendingLogicalLength = event.payload.originalLength
      del.capacity = event.payload.capacity
      del.originalCapacity = event.payload.capacity
      del.operation = { ...event.payload.operation }
      del.storageMode = event.payload.storageMode
      del.shrinkPolicy = event.payload.shrinkPolicy
      del.storage = createOccupiedStorage(
        event.payload.values,
        event.payload.capacity,
        "el",
      )
      del.readIndex = null
      del.writeIndex =
        event.payload.operation.kind === "value" &&
        event.payload.operation.occurrence === "all"
          ? 0
          : null
      del.sourceIndex = null
      del.destinationIndex = null
      del.activeSearchIndex = null
      del.removedElements = []
      del.retainedPrefixLength = 0
      del.shiftedIndices = []
      del.clearedIndices = []
      del.relocation = null
      del.shrinkStatus = null
      del.shrinkReason = null
      del.lastOperationDetails = {
        phase: "INITIALIZATION",
        label: "Initialization",
        formula: `n = ${del.originalLength}, C = ${del.capacity}`,
        detail: event.explanation.summary,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "INITIALIZATION",
        readIndex: "—",
        writeIndex: del.writeIndex !== null ? String(del.writeIndex) : "—",
        value:
          del.operation.kind === "index"
            ? `[${del.operation.index}]`
            : String(del.operation.value),
        operation: "init",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromDeletion(state, del)
      return true
    }

    case "deletion.target.found": {
      del.phase = "TARGET_FOUND"
      del.activeSearchIndex = event.payload.index
      del.readIndex = event.payload.index
      del.lastComparedValue = event.payload.value
      del.lastComparisonMatched = true
      state.activeIndices = [event.payload.index]
      del.lastOperationDetails = {
        phase: "TARGET_FOUND",
        label: "Target located",
        formula: `A[${event.payload.index}] == ${event.payload.value}`,
        detail: event.explanation.summary,
        readIndex: event.payload.index,
        value: event.payload.value,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "TARGET_FOUND",
        readIndex: `[${event.payload.index}]`,
        writeIndex: "—",
        value: String(event.payload.value),
        operation: "found",
        explanation: event.explanation.summary,
      })
      return true
    }

    case "deletion.element.removed": {
      del.phase = "REMOVING"
      const record = {
        element: { ...event.payload.element },
        originalIndex: event.payload.index,
        removedAtStep: event.stepIndex,
      }
      del.removedElements.push(record)
      del.sourceIndex = event.payload.index
      del.readIndex = event.payload.index
      state.activeIndices = [event.payload.index]
      del.lastOperationDetails = {
        phase: "REMOVING",
        label: "Capture removed element",
        formula: `removed = A[${event.payload.index}] (${event.payload.element.value})`,
        detail: event.explanation.summary,
        readIndex: event.payload.index,
        value: event.payload.element.value,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "REMOVING",
        readIndex: `[${event.payload.index}]`,
        writeIndex: del.writeIndex !== null ? `[${del.writeIndex}]` : "—",
        value: String(event.payload.element.value),
        operation: "remove",
        explanation: event.explanation.summary,
      })
      return true
    }

    case "element.shifted": {
      del.phase = "SHIFTING"
      del.sourceIndex = event.payload.fromIndex
      del.destinationIndex = event.payload.toIndex
      del.readIndex = event.payload.fromIndex
      del.writeIndex = event.payload.toIndex
      if (!del.shiftedIndices.includes(event.payload.toIndex)) {
        del.shiftedIndices.push(event.payload.toIndex)
      }
      state.activeShiftIndices = [event.payload.fromIndex, event.payload.toIndex]
      state.activeIndices = [event.payload.toIndex]
      del.lastOperationDetails = {
        phase: "SHIFTING",
        label: "Left-shift copy",
        formula: `A[${event.payload.toIndex}] <- A[${event.payload.fromIndex}]`,
        detail: `Copy element ${event.payload.value} left into index [${event.payload.toIndex}]. Remaining suffix shifts: ${event.payload.remainingShifts}.`,
        sourceIndex: event.payload.fromIndex,
        destinationIndex: event.payload.toIndex,
        readIndex: event.payload.fromIndex,
        writeIndex: event.payload.toIndex,
        value: event.payload.value,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "SHIFTING",
        readIndex: `[${event.payload.fromIndex}]`,
        writeIndex: `[${event.payload.toIndex}]`,
        value: String(event.payload.value),
        operation: `A[${event.payload.toIndex}]<-A[${event.payload.fromIndex}]`,
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromDeletion(state, del)
      return true
    }

    case "element.compacted": {
      del.phase = "COMPACTING"
      del.sourceIndex = event.payload.fromIndex
      del.destinationIndex = event.payload.toIndex
      del.readIndex = event.payload.fromIndex
      del.retainedPrefixLength = event.payload.writePointerAfter
      del.writeIndex = event.payload.writePointerAfter
      if (event.payload.fromIndex !== event.payload.toIndex) {
        if (!del.shiftedIndices.includes(event.payload.toIndex)) {
          del.shiftedIndices.push(event.payload.toIndex)
        }
        state.activeShiftIndices = [event.payload.fromIndex, event.payload.toIndex]
      } else {
        state.activeShiftIndices = null
      }
      state.activeIndices = [event.payload.toIndex]
      const inPlace = event.payload.fromIndex === event.payload.toIndex
      del.lastOperationDetails = {
        phase: "COMPACTING",
        label: inPlace ? "Retain in place" : "Compact element",
        formula: inPlace
          ? `write == read == ${event.payload.toIndex} (no copy write)`
          : `A[${event.payload.toIndex}] <- A[${event.payload.fromIndex}]`,
        detail: event.explanation.summary,
        readIndex: event.payload.fromIndex,
        writeIndex: event.payload.toIndex,
        sourceIndex: event.payload.fromIndex,
        destinationIndex: event.payload.toIndex,
        value: event.payload.element.value,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "COMPACTING",
        readIndex: `[${event.payload.fromIndex}]`,
        writeIndex: `[${event.payload.toIndex}]`,
        value: String(event.payload.element.value),
        operation: inPlace
          ? "retain"
          : `A[${event.payload.toIndex}]<-A[${event.payload.fromIndex}]`,
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromDeletion(state, del)
      return true
    }

    case "slot.cleared": {
      del.phase = "CLEARING"
      const idx = event.payload.index
      del.storage[idx] = { kind: "empty" }
      if (!del.clearedIndices.includes(idx)) {
        del.clearedIndices.push(idx)
      }
      del.sourceIndex = null
      del.destinationIndex = idx
      del.writeIndex = idx
      state.writingIndex = idx
      state.activeShiftIndices = null
      state.activeIndices = [idx]
      del.lastOperationDetails = {
        phase: "CLEARING",
        label: "Clear trailing slot",
        formula: `A[${idx}] = EMPTY`,
        detail: `Cleared trailing slot [${idx}] (previous value ${event.payload.previousValue ?? "—"}). Remaining to clear: ${event.payload.remainingToClear}.`,
        writeIndex: idx,
        destinationIndex: idx,
        value: event.payload.previousValue,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "CLEARING",
        readIndex: "—",
        writeIndex: `[${idx}]`,
        value: "EMPTY",
        operation: "clear.slot",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromDeletion(state, del)
      return true
    }

    case "array.length.updated": {
      del.phase = "LENGTH_UPDATE"
      del.logicalLength = event.payload.nextLength
      del.pendingLogicalLength = event.payload.nextLength
      state.activeShiftIndices = null
      state.writingIndex = null
      state.activeIndices = []
      del.lastOperationDetails = {
        phase: "LENGTH_UPDATE",
        label: "Update logical length",
        formula: `length = ${event.payload.previousLength} -> ${event.payload.nextLength}`,
        detail: `Committed logical length ${event.payload.nextLength} within allocated capacity ${event.payload.capacity}.`,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "LENGTH_UPDATE",
        readIndex: "—",
        writeIndex: "len",
        value: String(event.payload.nextLength),
        operation: "length.update",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromDeletion(state, del)
      return true
    }

    case "capacity.checked": {
      del.phase = "CAPACITY_CHECK"
      const n = event.payload.logicalLength
      const cap = event.payload.capacity
      del.lastOperationDetails = {
        phase: "CAPACITY_CHECK",
        label: "Shrink policy check",
        formula:
          del.storageMode === "dynamic" && del.shrinkPolicy === "quarter-full"
            ? `4 × ${n} <= ${cap} -> ${Boolean(event.payload.shouldShrink)} (${4 * n} <= ${cap})`
            : `${del.storageMode} mode · shrink ${del.shrinkPolicy}`,
        detail: event.explanation.summary,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "CAPACITY_CHECK",
        readIndex: `n=${n}`,
        writeIndex: `C=${cap}`,
        value: event.payload.shouldShrink ? "shrink" : "keep",
        operation: "check.shrink",
        explanation: event.explanation.summary,
      })
      return true
    }

    case "deletion.shrink.skipped": {
      del.shrinkStatus = event.payload.status
      del.shrinkReason = event.payload.reason
      del.lastOperationDetails = {
        phase: "CAPACITY_CHECK",
        label:
          event.payload.status === "failed"
            ? "Shrink allocation failed"
            : "Retain existing capacity",
        formula: `C = ${event.payload.capacity}`,
        detail: event.payload.reason,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "CAPACITY_CHECK",
        readIndex: "—",
        writeIndex: `C=${event.payload.capacity}`,
        value: event.payload.status,
        operation: "shrink.skip",
        explanation: event.payload.reason,
      })
      return true
    }

    case "memory.allocated": {
      del.phase = "ALLOCATING"
      const newSlots = createEmptySlots(event.payload.newCapacity)
      del.relocation = {
        oldCapacity: event.payload.oldCapacity,
        newCapacity: event.payload.newCapacity,
        growthFactor: event.payload.growthFactor,
        reason: "shrink",
        oldSlots: cloneArraySlots(del.storage),
        newSlots,
        copiedCount: 0,
        totalToCopy: del.logicalLength,
        activeSourceIndex: null,
        activeDestIndex: null,
        copiedIndices: [],
        committed: false,
      }
      del.lastOperationDetails = {
        phase: "ALLOCATING",
        label: "Allocate smaller storage",
        formula: `newC = max(1, n=${del.logicalLength}, floor(${event.payload.oldCapacity}/2)) = ${event.payload.newCapacity}`,
        detail: `Allocated ${event.payload.newCapacity} replacement slots before copying ${del.logicalLength} surviving elements.`,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "ALLOCATING",
        readIndex: `C=${event.payload.oldCapacity}`,
        writeIndex: `C'=${event.payload.newCapacity}`,
        value: `${event.payload.newCapacity} slots`,
        operation: "allocate",
        explanation: event.explanation.summary,
      })
      return true
    }

    case "element.relocated": {
      del.phase = "RELOCATING"
      if (del.relocation) {
        const idx = event.payload.destinationIndex
        const srcIdx = event.payload.sourceIndex
        del.relocation.activeSourceIndex = srcIdx
        del.relocation.activeDestIndex = idx
        del.relocation.newSlots[idx] = {
          kind: "occupied",
          element: { ...event.payload.element },
        }
        if (!del.relocation.copiedIndices.includes(idx)) {
          del.relocation.copiedIndices.push(idx)
        }
        del.relocation.copiedCount = del.relocation.copiedIndices.length
      }
      del.sourceIndex = event.payload.sourceIndex
      del.destinationIndex = event.payload.destinationIndex
      del.readIndex = event.payload.sourceIndex
      del.writeIndex = event.payload.destinationIndex
      state.writingIndex = event.payload.destinationIndex
      state.activeIndices = [event.payload.destinationIndex]
      del.lastOperationDetails = {
        phase: "RELOCATING",
        label: "Relocate surviving element",
        formula: `NewStorage[${event.payload.destinationIndex}] <- OldStorage[${event.payload.sourceIndex}]`,
        detail: `Copied surviving element ${event.payload.element.value} (${event.payload.element.id}) into compact slot [${event.payload.destinationIndex}].`,
        sourceIndex: event.payload.sourceIndex,
        destinationIndex: event.payload.destinationIndex,
        readIndex: event.payload.sourceIndex,
        writeIndex: event.payload.destinationIndex,
        value: event.payload.element.value,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "RELOCATING",
        readIndex: `Old[${event.payload.sourceIndex}]`,
        writeIndex: `New[${event.payload.destinationIndex}]`,
        value: String(event.payload.element.value),
        operation: "relocate",
        explanation: event.explanation.summary,
      })
      return true
    }

    case "storage.committed": {
      del.phase = "STORAGE_COMMIT"
      if (del.relocation) {
        del.storage = cloneArraySlots(del.relocation.newSlots)
        del.relocation.committed = true
        del.relocation.activeSourceIndex = null
        del.relocation.activeDestIndex = null
      }
      del.capacity = event.payload.newCapacity
      del.clearedIndices = []
      del.shrinkStatus = "shrunk"
      del.sourceIndex = null
      del.destinationIndex = null
      state.writingIndex = null
      state.activeIndices = []
      del.lastOperationDetails = {
        phase: "STORAGE_COMMIT",
        label: "Commit shrunken storage",
        formula: `capacity = ${event.payload.oldCapacity} -> ${event.payload.newCapacity}`,
        detail: `Committed ${event.payload.newCapacity}-slot buffer (logical length ${event.payload.logicalLength}).`,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: "STORAGE_COMMIT",
        readIndex: `C=${event.payload.oldCapacity}`,
        writeIndex: `C=${event.payload.newCapacity}`,
        value: `len=${event.payload.logicalLength}`,
        operation: "commit",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromDeletion(state, del)
      return true
    }

    case "capacity.updated": {
      del.capacity = event.payload.nextCapacity
      del.lastOperationDetails = {
        phase: del.phase,
        label: "Capacity updated",
        formula: `C = ${event.payload.previousCapacity} -> ${event.payload.nextCapacity}`,
        detail: event.explanation.summary,
      }
      return true
    }

    case "deletion.result": {
      del.result = {
        ...event.payload.result,
        operation: { ...event.payload.result.operation },
        updatedArray: [...event.payload.result.updatedArray],
        removedElements: event.payload.result.removedElements.map((rec) => ({
          ...rec,
          element: { ...rec.element },
        })),
        removedValues: [...event.payload.result.removedValues],
        originalRemovedIndices: [...event.payload.result.originalRemovedIndices],
      }
      del.phase =
        event.payload.result.status === "not-found" ? "NOT_FOUND" : "COMPLETED"
      del.shrinkStatus = event.payload.result.shrinkStatus
      del.shrinkReason = event.payload.result.shrinkReason ?? null
      del.sourceIndex = null
      del.destinationIndex = null
      del.activeSearchIndex = null
      state.writingIndex = null
      state.activeShiftIndices = null
      state.completedIndices = Array.from(
        { length: del.logicalLength },
        (_, i) => i,
      )
      del.lastOperationDetails = {
        phase: del.phase,
        label:
          event.payload.result.status === "not-found"
            ? "Target not found"
            : "Deletion complete",
        formula:
          event.payload.result.status === "not-found"
            ? `Unchanged · [${event.payload.result.updatedArray.join(", ")}]`
            : `len = ${del.logicalLength}/${del.capacity} · removed ${event.payload.result.removedCount}`,
        detail: event.explanation.summary,
      }
      del.history.push({
        stepIndex: event.stepIndex,
        phase: del.phase,
        readIndex: "—",
        writeIndex: `n=${event.payload.result.logicalLength}`,
        value:
          event.payload.result.status === "not-found"
            ? "not found"
            : `removed=${event.payload.result.removedCount}`,
        operation: "result",
        explanation: event.explanation.summary,
      })
      syncVisualSlotsFromDeletion(state, del)
      return true
    }

    default:
      return false
  }
}

export function syncArrayDeletionSharedEvent(
  state: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const del = state.arrayDeletionState
  if (!del) return

  if (event.type === "pointer.move") {
    if (event.payload.name === "i" || event.payload.name === "read") {
      del.readIndex = event.payload.index
      if (del.phase === "INITIALIZATION" || del.phase === "SEARCHING") {
        del.activeSearchIndex = event.payload.index
        if (
          del.operation.kind === "value" &&
          del.operation.occurrence === "first"
        ) {
          del.phase = "SEARCHING"
        }
      }
    } else if (event.payload.name === "write" || event.payload.name === "dst") {
      del.writeIndex = event.payload.index
      del.destinationIndex = event.payload.index
    }
  } else if (event.type === "element.read") {
    del.readIndex = event.payload.index
    if (del.phase === "SEARCHING") {
      del.activeSearchIndex = event.payload.index
    } else if (del.relocation && !del.relocation.committed) {
      del.relocation.activeSourceIndex = event.payload.index
    } else {
      del.sourceIndex = event.payload.index
    }
    del.lastOperationDetails = {
      phase: del.phase,
      label:
        del.phase === "SEARCHING"
          ? "Inspect candidate element"
          : del.relocation && !del.relocation.committed
            ? "Read old storage for relocation"
            : "Read source element",
      formula:
        del.relocation && !del.relocation.committed
          ? `read OldStorage[${event.payload.index}] = ${event.payload.value}`
          : `read A[${event.payload.index}] = ${event.payload.value}`,
      detail: event.explanation.summary,
      readIndex: event.payload.index,
      writeIndex: del.writeIndex,
      sourceIndex: event.payload.index,
      destinationIndex: del.destinationIndex,
      value: event.payload.value,
    }
  } else if (event.type === "element.compare") {
    const matched = event.payload.outcome === "eq"
    const isSearch =
      del.operation.kind === "value" && del.operation.occurrence === "first"
    del.phase = isSearch ? "SEARCHING" : "COMPACTING"
    del.readIndex = event.payload.leftIndex
    del.lastComparedValue = event.payload.leftValue
    del.lastComparisonMatched = matched
    del.lastOperationDetails = {
      phase: del.phase,
      label: matched ? "Target value matched" : "Value does not match target",
      formula: `${event.payload.leftValue} ${matched ? "==" : "!="} ${event.payload.rightValue}`,
      detail: event.explanation.summary,
      readIndex: event.payload.leftIndex,
      writeIndex: del.writeIndex,
      value: event.payload.leftValue,
    }
    del.history.push({
      stepIndex: event.stepIndex,
      phase: del.phase,
      readIndex: `[${event.payload.leftIndex}]`,
      writeIndex: del.writeIndex !== null ? `[${del.writeIndex}]` : "—",
      value: String(event.payload.leftValue),
      operation: matched ? "eq" : "neq",
      explanation: event.explanation.summary,
    })
  } else if (event.type === "element.write") {
    const idx = event.payload.index
    const existingItem = state.items.find(
      (it) => it.id === event.payload.itemId,
    ) ?? {
      id: event.payload.itemId ?? `el-${idx}`,
      value: event.payload.nextValue,
      initialIndex: event.payload.initialIndex ?? idx,
    }
    del.storage[idx] = {
      kind: "occupied",
      element: {
        ...existingItem,
        value: event.payload.nextValue,
        initialIndex: event.payload.initialIndex ?? existingItem.initialIndex,
      },
    }
    del.destinationIndex = idx
    del.writeIndex = idx
    syncVisualSlotsFromDeletion(state, del)
  } else if (event.type === "execution.completed") {
    if (del.phase !== "NOT_FOUND") {
      del.phase = "COMPLETED"
    }
    del.sourceIndex = null
    del.destinationIndex = null
    del.activeSearchIndex = null
    syncVisualSlotsFromDeletion(state, del)
  }
}
