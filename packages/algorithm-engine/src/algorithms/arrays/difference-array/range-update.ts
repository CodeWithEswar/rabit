import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  DifferenceRepresentation,
  EndpointConvention,
  RangeUpdateHistoryEntry,
  RangeUpdateSpec,
} from "../../../structures/arrays/difference-array-state"
import { verifyClosedSignalInvariant } from "./construction"
import { assertSafeDifferenceInteger, resolveRangeEndpoints } from "./schema"

/**
 * Direct reference kernel mutating `a` over inclusive indices [left, right].
 * Metrics when valid: inputReads = k, additions = k, writes = k where k = right - left + 1.
 */
export function directRangeAdd(
  a: number[],
  left: number,
  right: number,
  delta: number,
): { reads: number; additions: number; writes: number } {
  let reads = 0
  let additions = 0
  let writes = 0
  for (let i = left; i <= right; i++) {
    const next = assertSafeDifferenceInteger(a[i]! + delta, `direct update A[${i}]`)
    a[i] = next
    reads += 1
    additions += 1
    writes += 1
  }
  return { reads, additions, writes }
}

export function paddedRangeAdd(
  d: number[],
  left: number,
  right: number,
  delta: number,
): void {
  if (left < 0 || right < left || right + 1 >= d.length) {
    throw new Error(`Invalid padded range endpoints [${left}, ${right}] for buffer length ${d.length}.`)
  }
  const nextStart = assertSafeDifferenceInteger(d[left]! + delta, `padded D[${left}]`)
  const nextCancel = assertSafeDifferenceInteger(
    d[right + 1]! - delta,
    `padded D[${right + 1}]`,
  )
  d[left] = nextStart
  d[right + 1] = nextCancel
}

export function standardRangeAdd(
  d: number[],
  left: number,
  right: number,
  delta: number,
): void {
  if (left < 0 || right < left || right >= d.length) {
    throw new Error(`Invalid standard range endpoints [${left}, ${right}] for buffer length ${d.length}.`)
  }
  const nextStart = assertSafeDifferenceInteger(d[left]! + delta, `standard D[${left}]`)
  const hasCancel = right + 1 < d.length
  const nextCancel = hasCancel
    ? assertSafeDifferenceInteger(d[right + 1]! - delta, `standard D[${right + 1}]`)
    : 0
  d[left] = nextStart
  if (hasCancel) {
    d[right + 1] = nextCancel
  }
}

export function* executeRangeUpdateWithTrace(params: {
  difference: number[]
  directArray?: number[]
  logicalLength: number
  representation: DifferenceRepresentation
  endpointConvention: EndpointConvention
  update: RangeUpdateSpec
  kind?: "apply" | "undo" | "redo"
  deferredReconstruction: boolean
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, RangeUpdateHistoryEntry, undefined> {
  const {
    difference,
    directArray,
    logicalLength,
    representation,
    endpointConvention,
    update,
    kind = "apply",
    deferredReconstruction,
    context,
  } = params

  const resolved = resolveRangeEndpoints({
    left: update.left,
    right: update.right,
    logicalLength,
    convention: endpointConvention,
  })

  if (!resolved.valid) {
    const rejectedEntry: RangeUpdateHistoryEntry = {
      updateId: update.id,
      left: update.left,
      right: update.right,
      inclusiveRight: null,
      endpointConvention,
      delta: update.delta,
      kind,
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
      reason: resolved.reason,
    }
    yield context.record({
      type: "difference.update.rejected",
      locationKey: "update.validate",
      payload: {
        entry: rejectedEntry,
      },
    })
    return rejectedEntry
  }

  if (resolved.isNoop) {
    const noopEntry: RangeUpdateHistoryEntry = {
      updateId: update.id,
      left: update.left,
      right: update.right,
      inclusiveRight: null,
      endpointConvention,
      delta: update.delta,
      kind: "noop",
      status: "noop",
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
      reason: `Empty half-open interval [${update.left}, ${update.right}) is a zero-cost no-op.`,
    }
    yield context.record({
      type: "difference.update.completed",
      locationKey: "update.validate",
      payload: {
        entry: noopEntry,
        outputIsCurrent: true,
        closedSignalSum:
          representation === "padded" ? verifyClosedSignalInvariant(difference).sum : null,
        closedSignalValid:
          representation === "padded" ? verifyClosedSignalInvariant(difference).valid : null,
      },
    })
    return noopEntry
  }

  const { startIndex, cancelSlotIndex, inclusiveRight, affectedCount } = resolved
  const hasCancelBoundary =
    representation === "padded" || cancelSlotIndex < difference.length
  const effectiveCancelIndex = hasCancelBoundary ? cancelSlotIndex : null

  // Pre-compute and validate both boundary updates transactionally before mutating
  const startBefore = difference[startIndex]!
  const cancelBefore =
    effectiveCancelIndex !== null ? difference[effectiveCancelIndex]! : null

  let startAfter: number
  let cancelAfter: number | null = null
  try {
    startAfter = assertSafeDifferenceInteger(
      startBefore + update.delta,
      `start boundary D[${startIndex}]`,
    )
    if (effectiveCancelIndex !== null && cancelBefore !== null) {
      cancelAfter = assertSafeDifferenceInteger(
        cancelBefore - update.delta,
        `cancellation boundary D[${effectiveCancelIndex}]`,
      )
    }
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Arithmetic overflow during boundary validation."
    const rejectedEntry: RangeUpdateHistoryEntry = {
      updateId: update.id,
      left: update.left,
      right: update.right,
      inclusiveRight,
      endpointConvention,
      delta: update.delta,
      kind,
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
      reason,
    }
    yield context.record({
      type: "difference.update.rejected",
      locationKey: "update.validate",
      payload: {
        entry: rejectedEntry,
      },
    })
    return rejectedEntry
  }

  yield context.record({
    type: "difference.update.started",
    locationKey: "update.validate",
    payload: {
      updateId: update.id,
      kind,
      left: update.left,
      right: update.right,
      endpointConvention,
      delta: update.delta,
      startIndex,
      cancelIndex: effectiveCancelIndex,
      inclusiveRange: [startIndex, inclusiveRight!],
      affectedCount,
    },
  })

  // Step 1: Read & update start boundary D[startIndex] += delta
  yield context.record({
    type: "difference.boundary.read",
    locationKey: "update.start-boundary",
    metricDeltas: {
      reads: 1,
      boundaryReads: 1,
    },
    payload: {
      index: startIndex,
      role: "start",
      value: startBefore,
    },
  })

  if (directArray && inclusiveRight !== null) {
    directRangeAdd(directArray, startIndex, inclusiveRight, update.delta)
  }

  difference[startIndex] = startAfter
  yield context.record({
    type: "difference.boundary.updated",
    locationKey: "update.start-boundary",
    metricDeltas: {
      writes: 1,
      boundaryWrites: 1,
      additions: 1,
    },
    payload: {
      index: startIndex,
      role: "start",
      op: "add",
      before: startBefore,
      after: startAfter,
      delta: update.delta,
      isSentinel: false,
      formula: `D[${startIndex}] = ${startBefore} + (${update.delta}) = ${startAfter}`,
      directWrittenCount:
        directArray && effectiveCancelIndex === null ? affectedCount : undefined,
      directSnapshot:
        directArray && effectiveCancelIndex === null ? [...directArray] : undefined,
    },
  })

  // Step 2: Read & update cancellation boundary D[cancelIndex] -= delta (if within buffer)
  if (effectiveCancelIndex !== null && cancelBefore !== null && cancelAfter !== null) {
    yield context.record({
      type: "difference.boundary.read",
      locationKey: "update.cancel-boundary",
      metricDeltas: {
        reads: 1,
        boundaryReads: 1,
      },
      payload: {
        index: effectiveCancelIndex,
        role: "cancel",
        value: cancelBefore,
      },
    })

    difference[effectiveCancelIndex] = cancelAfter
    yield context.record({
      type: "difference.boundary.updated",
      locationKey: "update.cancel-boundary",
      metricDeltas: {
        writes: 1,
        boundaryWrites: 1,
        subtractions: 1,
      },
      payload: {
        index: effectiveCancelIndex,
        role: "cancel",
        op: "subtract",
        before: cancelBefore,
        after: cancelAfter,
        delta: update.delta,
        isSentinel:
          representation === "padded" && effectiveCancelIndex === logicalLength,
        formula: `D[${effectiveCancelIndex}] = ${cancelBefore} - (${update.delta}) = ${cancelAfter}`,
        directWrittenCount: directArray ? affectedCount : undefined,
        directSnapshot: directArray ? [...directArray] : undefined,
      },
    })
  }

  if (deferredReconstruction) {
    yield context.record({
      type: "difference.output.invalidated",
      locationKey: "update.commit",
      payload: {
        reason: `Committed boundary update [${startIndex}, ${inclusiveRight}]; materialized output requires reconstruction.`,
      },
    })
  }

  const closed =
    representation === "padded"
      ? verifyClosedSignalInvariant(difference)
      : { sum: null, valid: null }

  const entry: RangeUpdateHistoryEntry = {
    updateId: update.id,
    left: update.left,
    right: update.right,
    inclusiveRight,
    endpointConvention,
    delta: update.delta,
    kind,
    status: "applied",
    startIndex,
    cancelIndex: effectiveCancelIndex,
    startBefore,
    startAfter,
    cancelBefore,
    cancelAfter,
    boundaryReads: effectiveCancelIndex !== null ? 2 : 1,
    boundaryWrites: effectiveCancelIndex !== null ? 2 : 1,
    additions: 1,
    subtractions: effectiveCancelIndex !== null ? 1 : 0,
    affectedCount,
  }

  yield context.record({
    type: "difference.update.completed",
    locationKey: "update.commit",
    payload: {
      entry,
      outputIsCurrent: !deferredReconstruction,
      closedSignalSum: closed.sum,
      closedSignalValid: closed.valid,
    },
  })

  return entry
}
