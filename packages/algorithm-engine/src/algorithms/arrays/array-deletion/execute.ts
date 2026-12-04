import type {
  ArrayItemState,
  ExecutionContextInterface,
} from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { evaluateDeletionShrinkPolicy } from "../../../structures/arrays/array-capacity-policy"
import {
  cloneArraySlot,
  createEmptySlots,
  createOccupiedStorage,
  slotsToLogicalArray,
  type ArraySlot,
} from "../../../structures/arrays/array-storage"
import type {
  DeletionResult,
  RemovedElementRecord,
} from "../../../structures/arrays/array-deletion-state"
import { runIndexedDeletionKernel } from "./deletion-kernel"
import {
  arrayDeletionInputSchema,
  type ArrayDeletionInput,
} from "./schema"
import { runStableCompactionKernel } from "./stable-compaction"

export interface ArrayDeletionExecutionOptions {
  /**
   * Controlled test-only failure injector verifying transactional safety when
   * optional shrinking allocation fails after a valid deletion (Section 31).
   */
  simulateShrinkAllocationFailure?: boolean
}

export function* executeArrayDeletion(
  rawInput: ArrayDeletionInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
  executionOptions?: ArrayDeletionExecutionOptions,
): Generator<ExecutionEvent, void, void> {
  const parsed = arrayDeletionInputSchema.parse(rawInput)
  const values = [...parsed.values]
  const n = values.length
  let capacity = parsed.capacity
  const originalCapacity = parsed.capacity
  const storageMode =
    variant === "dynamic"
      ? "dynamic"
      : variant === "fixed"
        ? "fixed"
        : parsed.storageMode
  // Fixed-capacity mode must never execute shrinking even if requested
  const effectiveShrinkPolicy =
    storageMode === "dynamic" ? parsed.shrinkPolicy : "disabled"
  const operation = { ...parsed.operation }

  let workingSlots: ArraySlot[] = createOccupiedStorage(values, capacity, "el")

  let searchReads = 0
  let removedElementReads = 0
  let shiftReads = 0
  let compactionReads = 0
  let relocationReads = 0
  let comparisons = 0
  let shiftWrites = 0
  let compactionWrites = 0
  let relocationWrites = 0
  let shifts = 0
  let slotClears = 0
  let relocationCopies = 0
  let allocationCount = 0
  let lengthUpdates = 0
  let capacityUpdates = 0

  const opSummary =
    operation.kind === "index"
      ? `delete @ [${operation.index}]`
      : `delete ${operation.occurrence} ${operation.value}`

  yield context.record({
    type: "execution.started",
    locationKey: "validate.index",
    payload: {
      inputSummary: `[${values.join(", ")}] | cap=${capacity} | ${opSummary} (${storageMode}, shrink=${effectiveShrinkPolicy})`,
      elementCount: n,
    },
    explanation: {
      key: "execution.started",
      summary: `Validated array deletion (${opSummary}; n=${n}, C=${capacity}, ${storageMode}, shrink=${effectiveShrinkPolicy}).`,
    },
  })

  yield context.record({
    type: "deletion.initialized",
    locationKey: "validate.index",
    metricDeltas: { peakStorageSlots: capacity },
    payload: {
      values: [...values],
      originalLength: n,
      capacity,
      operation,
      storageMode,
      shrinkPolicy: effectiveShrinkPolicy,
    },
  })

  let newLength = n
  let removedRecords: RemovedElementRecord[] = []
  let didDelete = false

  if (operation.kind === "index") {
    const res = yield* runIndexedDeletionKernel(
      workingSlots,
      n,
      operation.index,
      "index",
      context,
    )
    removedElementReads = res.removedElementRead
    shiftReads = res.shiftReads
    shiftWrites = res.shiftWrites
    shifts = res.shifts
    slotClears = res.slotClears
    lengthUpdates = res.lengthUpdates
    removedRecords = [res.removedRecord]
    newLength = res.nextLength
    didDelete = true
  } else if (operation.occurrence === "first") {
    let foundIndex = -1
    let foundElement: ArrayItemState | null = null

    for (let i = 0; i < n; i++) {
      context.checkCancelled()
      const slot = workingSlots[i]
      if (!slot || slot.kind !== "occupied") {
        throw new Error(`Expected occupied slot at index [${i}] during search.`)
      }
      const element: ArrayItemState = { ...slot.element }

      yield context.record({
        type: "pointer.move",
        locationKey: "search.read",
        payload: {
          name: "i",
          index: i,
          role: "primary",
        },
        explanation: {
          key: "pointer.move",
          summary: `Inspect candidate index i = ${i} for value ${operation.value}.`,
        },
      })

      searchReads += 1
      yield context.record({
        type: "element.read",
        locationKey: "search.read",
        metricDeltas: { reads: 1, searchReads: 1 },
        payload: {
          index: i,
          value: element.value,
        },
        explanation: {
          key: "element.read",
          summary: `Read A[${i}] = ${element.value} during Linear Search.`,
        },
      })

      comparisons += 1
      const matched = element.value === operation.value
      const outcome = matched
        ? ("eq" as const)
        : element.value < operation.value
          ? ("lt" as const)
          : ("gt" as const)

      yield context.record({
        type: "element.compare",
        locationKey: "search.compare",
        metricDeltas: { comparisons: 1 },
        payload: {
          leftIndex: i,
          rightIndex: i,
          leftValue: element.value,
          rightValue: operation.value,
          outcome,
        },
        explanation: {
          key: "element.compare",
          summary: matched
            ? `A[${i}] (${element.value}) == ${operation.value} -> match found.`
            : `A[${i}] (${element.value}) != ${operation.value} -> continue search.`,
        },
      })

      if (matched) {
        foundIndex = i
        foundElement = element
        break
      }
    }

    if (foundIndex === -1 || !foundElement) {
      const totalReads = searchReads
      const notFoundResult: DeletionResult = {
        status: "not-found",
        updatedArray: [...values],
        removedElements: [],
        removedValues: [],
        originalRemovedIndices: [],
        removedCount: 0,
        logicalLength: n,
        capacity,
        originalLength: n,
        originalCapacity,
        operation,
        storageMode,
        shrinkPolicy: effectiveShrinkPolicy,
        shrinkStatus: "not-applicable",
        shrinkReason: "Target value not found; array and capacity remained unchanged.",
        totalReads,
        searchReads,
        removedElementReads: 0,
        shiftReads: 0,
        compactionReads: 0,
        relocationReads: 0,
        comparisons,
        totalWrites: 0,
        shiftWrites: 0,
        compactionWrites: 0,
        relocationWrites: 0,
        shifts: 0,
        slotClears: 0,
        relocationCopies: 0,
        allocationCount: 0,
        lengthUpdates: 0,
        capacityUpdates: 0,
      }

      yield context.record({
        type: "deletion.result",
        locationKey: "return.result",
        payload: { result: notFoundResult },
      })

      yield context.record({
        type: "execution.completed",
        locationKey: "return.result",
        payload: {
          summary: `Target ${operation.value} not found in [${values.join(", ")}]; array unchanged.`,
          completedIndices: Array.from({ length: n }, (_, idx) => idx),
        },
      })
      return
    }

    yield context.record({
      type: "deletion.target.found",
      locationKey: "search.compare",
      payload: {
        index: foundIndex,
        value: foundElement.value,
        element: foundElement,
        occurrence: "first",
      },
    })

    const res = yield* runIndexedDeletionKernel(
      workingSlots,
      n,
      foundIndex,
      "first",
      context,
    )
    removedElementReads = res.removedElementRead
    shiftReads = res.shiftReads
    shiftWrites = res.shiftWrites
    shifts = res.shifts
    slotClears = res.slotClears
    lengthUpdates = res.lengthUpdates
    removedRecords = [res.removedRecord]
    newLength = res.nextLength
    didDelete = true
  } else {
    // All-occurrences stable in-place compaction
    const compactRes = yield* runStableCompactionKernel(
      workingSlots,
      n,
      operation.value,
      context,
    )
    compactionReads = compactRes.reads
    comparisons = compactRes.comparisons
    compactionWrites = compactRes.compactionWrites
    slotClears = compactRes.slotClears
    lengthUpdates = compactRes.lengthUpdates
    removedRecords = compactRes.removedRecords
    newLength = compactRes.nextLength
    didDelete = removedRecords.length > 0

    if (!didDelete) {
      const notFoundResult: DeletionResult = {
        status: "not-found",
        updatedArray: [...values],
        removedElements: [],
        removedValues: [],
        originalRemovedIndices: [],
        removedCount: 0,
        logicalLength: n,
        capacity,
        originalLength: n,
        originalCapacity,
        operation,
        storageMode,
        shrinkPolicy: effectiveShrinkPolicy,
        shrinkStatus: "not-applicable",
        shrinkReason: "Target value not found; array and capacity remained unchanged.",
        totalReads: compactionReads,
        searchReads: 0,
        removedElementReads: 0,
        shiftReads: 0,
        compactionReads,
        relocationReads: 0,
        comparisons,
        totalWrites: 0,
        shiftWrites: 0,
        compactionWrites: 0,
        relocationWrites: 0,
        shifts: 0,
        slotClears: 0,
        relocationCopies: 0,
        allocationCount: 0,
        lengthUpdates: 0,
        capacityUpdates: 0,
      }

      yield context.record({
        type: "deletion.result",
        locationKey: "return.result",
        payload: { result: notFoundResult },
      })

      yield context.record({
        type: "execution.completed",
        locationKey: "return.result",
        payload: {
          summary: `No occurrences of ${operation.value} found; array unchanged.`,
          completedIndices: Array.from({ length: n }, (_, idx) => idx),
        },
      })
      return
    }
  }

  // Post-deletion shrink evaluation (at most once per deletion)
  let shrinkStatus: DeletionResult["shrinkStatus"] =
    storageMode === "fixed" ? "not-applicable" : "disabled"
  let shrinkReason: string | undefined

  const shrinkDecision = evaluateDeletionShrinkPolicy(
    newLength,
    capacity,
    storageMode,
    effectiveShrinkPolicy,
  )
  shrinkStatus = shrinkDecision.status
  shrinkReason = shrinkDecision.reason

  yield context.record({
    type: "capacity.checked",
    locationKey: "check.shrink",
    metricDeltas: { capacityChecks: 1 },
    payload: {
      logicalLength: newLength,
      capacity,
      storageMode,
      fits: true,
      needsExpansion: false,
      exceeded: false,
      checkKind: "shrink",
      shouldShrink: shrinkDecision.shouldShrink,
      shrinkPolicy: effectiveShrinkPolicy,
    },
    explanation: {
      key: "capacity.checked",
      summary: shrinkDecision.reason,
    },
  })

  if (!shrinkDecision.shouldShrink) {
    yield context.record({
      type: "deletion.shrink.skipped",
      locationKey: "check.shrink",
      payload: {
        status:
          shrinkDecision.status === "shrunk"
            ? "above-threshold"
            : shrinkDecision.status,
        logicalLength: newLength,
        capacity,
        reason: shrinkDecision.reason,
      },
    })
  } else if (executionOptions?.simulateShrinkAllocationFailure) {
    shrinkStatus = "failed"
    shrinkReason = `Optional shrink allocation to capacity ${shrinkDecision.newCapacity} failed; valid post-deletion storage (${capacity} slots) preserved.`
    yield context.record({
      type: "deletion.shrink.skipped",
      locationKey: "allocate.storage",
      payload: {
        status: "failed",
        logicalLength: newLength,
        capacity,
        reason: shrinkReason,
      },
    })
  } else {
    const newCapacity = shrinkDecision.newCapacity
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
        growthFactor: shrinkDecision.shrinkFactor,
        reason: "shrink",
      },
      explanation: {
        key: "memory.allocated",
        summary: `Allocated shrunken buffer of capacity ${newCapacity} (halved from ${capacity}).`,
      },
    })

    const nextSlots = createEmptySlots(newCapacity)
    for (let k = 0; k < newLength; k++) {
      context.checkCancelled()
      const slot = workingSlots[k]
      if (slot && slot.kind === "occupied") {
        relocationReads += 1
        yield context.record({
          type: "element.read",
          locationKey: "relocate.element",
          metricDeltas: { reads: 1, relocationReads: 1 },
          payload: {
            index: k,
            value: slot.element.value,
          },
          explanation: {
            key: "element.read",
            summary: `Read OldStorage[${k}] = ${slot.element.value} for shrinking relocation.`,
          },
        })

        nextSlots[k] = cloneArraySlot(slot)
        relocationCopies += 1
        relocationWrites += 1

        yield context.record({
          type: "element.relocated",
          locationKey: "relocate.element",
          metricDeltas: {
            relocationCopies: 1,
            writes: 1,
            relocationWrites: 1,
          },
          payload: {
            sourceIndex: k,
            destinationIndex: k,
            element: { ...slot.element },
          },
        })
      }
    }

    const oldCap = capacity
    workingSlots = nextSlots
    capacity = newCapacity
    capacityUpdates += 1

    yield context.record({
      type: "storage.committed",
      locationKey: "commit.storage",
      payload: {
        oldCapacity: oldCap,
        newCapacity: capacity,
        logicalLength: newLength,
      },
    })

    yield context.record({
      type: "capacity.updated",
      locationKey: "commit.storage",
      payload: {
        previousCapacity: oldCap,
        nextCapacity: capacity,
        reason: "shrink",
      },
    })
  }

  const updatedArray = slotsToLogicalArray(workingSlots, newLength)
  const totalReads =
    searchReads +
    removedElementReads +
    shiftReads +
    compactionReads +
    relocationReads
  const totalWrites = shiftWrites + compactionWrites + relocationWrites

  const finalResult: DeletionResult = {
    status: "deleted",
    updatedArray,
    removedElements: removedRecords,
    removedValues: removedRecords.map((r) => r.element.value),
    originalRemovedIndices: removedRecords.map((r) => r.originalIndex),
    removedCount: removedRecords.length,
    logicalLength: newLength,
    capacity,
    originalLength: n,
    originalCapacity,
    operation,
    storageMode,
    shrinkPolicy: effectiveShrinkPolicy,
    shrinkStatus,
    shrinkReason,
    totalReads,
    searchReads,
    removedElementReads,
    shiftReads,
    compactionReads,
    relocationReads,
    comparisons,
    totalWrites,
    shiftWrites,
    compactionWrites,
    relocationWrites,
    shifts,
    slotClears,
    relocationCopies,
    allocationCount,
    lengthUpdates,
    capacityUpdates,
  }

  yield context.record({
    type: "deletion.result",
    locationKey: "return.result",
    payload: { result: finalResult },
  })

  yield context.record({
    type: "execution.completed",
    locationKey: "return.result",
    payload: {
      summary: `Deleted ${finalResult.removedCount} element(s); result [${updatedArray.join(", ")}] (len=${newLength}/${capacity}).`,
      completedIndices: Array.from({ length: newLength }, (_, idx) => idx),
    },
  })
}
