import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  DifferenceRepresentation,
  EndpointConvention,
  RangeUpdateHistoryEntry,
  RangeUpdateSpec,
} from "../../../structures/arrays/difference-array-state"
import { executeRangeUpdateWithTrace } from "./range-update"
import { assertSafeDifferenceInteger, resolveRangeEndpoints } from "./schema"

/**
 * Validates an entire batch atomically before executing any boundary mutation.
 * If any enabled update fails validation or overflows safe integers, zero mutations occur.
 */
export function validateBatchUpdates(params: {
  baseDifference: readonly number[]
  updates: readonly RangeUpdateSpec[]
  logicalLength: number
  representation: DifferenceRepresentation
  endpointConvention: EndpointConvention
}): { valid: true } | { valid: false; failedUpdate: RangeUpdateSpec; reason: string } {
  const {
    baseDifference,
    updates,
    logicalLength,
    representation,
    endpointConvention,
  } = params

  const shadow = [...baseDifference]
  for (const update of updates) {
    if (update.enabled === false) continue
    const resolved = resolveRangeEndpoints({
      left: update.left,
      right: update.right,
      logicalLength,
      convention: endpointConvention,
    })
    if (!resolved.valid) {
      return { valid: false, failedUpdate: update, reason: resolved.reason }
    }
    if (resolved.isNoop) continue
    try {
      shadow[resolved.startIndex] = assertSafeDifferenceInteger(
        shadow[resolved.startIndex]! + update.delta,
        `batch D[${resolved.startIndex}]`,
      )
      if (
        representation === "padded" ||
        resolved.cancelSlotIndex < shadow.length
      ) {
        shadow[resolved.cancelSlotIndex] = assertSafeDifferenceInteger(
          shadow[resolved.cancelSlotIndex]! - update.delta,
          `batch D[${resolved.cancelSlotIndex}]`,
        )
      }
    } catch (err) {
      return {
        valid: false,
        failedUpdate: update,
        reason: err instanceof Error ? err.message : "Batch arithmetic overflow.",
      }
    }
  }
  return { valid: true }
}

export function* executeBatchUpdatesWithTrace(params: {
  difference: number[]
  directArray?: number[]
  updates: readonly RangeUpdateSpec[]
  logicalLength: number
  representation: DifferenceRepresentation
  endpointConvention: EndpointConvention
  deferredReconstruction: boolean
  undoLastApplied?: boolean
  redoLastUndone?: boolean
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<
  ExecutionEvent,
  { entries: RangeUpdateHistoryEntry[]; rejected: boolean },
  undefined
> {
  const {
    difference,
    directArray,
    updates,
    logicalLength,
    representation,
    endpointConvention,
    deferredReconstruction,
    undoLastApplied = false,
    redoLastUndone = false,
    context,
  } = params

  const activeUpdates = updates.filter((u) => u.enabled !== false)
  const batchCheck = validateBatchUpdates({
    baseDifference: difference,
    updates: activeUpdates,
    logicalLength,
    representation,
    endpointConvention,
  })

  if (!batchCheck.valid) {
    const failed = batchCheck.failedUpdate
    const rejectedEntry: RangeUpdateHistoryEntry = {
      updateId: failed.id,
      left: failed.left,
      right: failed.right,
      inclusiveRight: null,
      endpointConvention,
      delta: failed.delta,
      kind: "apply",
      status: "rejected",
      startIndex: null,
      cancelIndex: null,
      startBefore: null,
      startAfter: null,
      cancelBefore: null,
      cancelAfter: null,
      boundaryReads: 0,
      boundaryWrites: 0,
      additions: 0,
      subtractions: 0,
      affectedCount: 0,
      reason: `Batch rejected atomically at ${failed.id}: ${batchCheck.reason}`,
    }
    yield context.record({
      type: "difference.update.rejected",
      locationKey: "update.validate",
      payload: {
        entry: rejectedEntry,
      },
    })
    return { entries: [rejectedEntry], rejected: true }
  }

  const entries: RangeUpdateHistoryEntry[] = []
  let lastAppliedUpdate: RangeUpdateSpec | null = null

  for (const update of activeUpdates) {
    const entry = yield* executeRangeUpdateWithTrace({
      difference,
      directArray,
      logicalLength,
      representation,
      endpointConvention,
      update,
      kind: "apply",
      deferredReconstruction,
      context,
    })
    entries.push(entry)
    if (entry.status === "applied") {
      lastAppliedUpdate = update
    }
  }

  if (undoLastApplied && lastAppliedUpdate) {
    const inverseUpdate: RangeUpdateSpec = {
      ...lastAppliedUpdate,
      id: `${lastAppliedUpdate.id}-undo`,
      delta: -lastAppliedUpdate.delta,
    }
    const undoEntry = yield* executeRangeUpdateWithTrace({
      difference,
      directArray,
      logicalLength,
      representation,
      endpointConvention,
      update: inverseUpdate,
      kind: "undo",
      deferredReconstruction,
      context,
    })
    entries.push(undoEntry)

    if (redoLastUndone) {
      const redoEntry = yield* executeRangeUpdateWithTrace({
        difference,
        directArray,
        logicalLength,
        representation,
        endpointConvention,
        update: {
          ...lastAppliedUpdate,
          id: `${lastAppliedUpdate.id}-redo`,
        },
        kind: "redo",
        deferredReconstruction,
        context,
      })
      entries.push(redoEntry)
    }
  }

  return { entries, rejected: false }
}
