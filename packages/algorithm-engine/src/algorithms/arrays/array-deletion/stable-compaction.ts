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

export interface StableCompactionMetrics {
  reads: number
  comparisons: number
  compactionWrites: number
  slotClears: number
  lengthUpdates: number
  removedRecords: RemovedElementRecord[]
  nextLength: number
}

/**
 * Single-pass stable in-place compaction removing all occurrences of `target`
 * via read/write pointers while retaining surviving element IDs and relative order.
 * Self-writes (when write === read) are never emitted or counted.
 */
export function* runStableCompactionKernel(
  workingSlots: ArraySlot[],
  length: number,
  target: number,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, StableCompactionMetrics, void> {
  let write = 0
  let reads = 0
  let comparisons = 0
  let compactionWrites = 0
  const removedRecords: RemovedElementRecord[] = []

  yield context.record({
    type: "pointer.move",
    locationKey: "compact.read",
    payload: {
      name: "write",
      index: 0,
      role: "secondary",
    },
    explanation: {
      key: "pointer.move",
      summary: "Initialize write pointer W = 0 for stable compaction.",
    },
  })

  for (let read = 0; read < length; read++) {
    context.checkCancelled()
    const slot = workingSlots[read]
    if (!slot || slot.kind !== "occupied") {
      throw new Error(`Expected occupied slot at read index [${read}].`)
    }
    const element: ArrayItemState = { ...slot.element }

    yield context.record({
      type: "pointer.move",
      locationKey: "compact.read",
      payload: {
        name: "read",
        index: read,
        role: "primary",
      },
      explanation: {
        key: "pointer.move",
        summary: `Advance read pointer R = ${read} (W = ${write}).`,
      },
    })

    reads += 1
    yield context.record({
      type: "element.read",
      locationKey: "compact.read",
      metricDeltas: { reads: 1, compactionReads: 1 },
      payload: {
        index: read,
        value: element.value,
      },
      explanation: {
        key: "element.read",
        summary: `Read A[${read}] = ${element.value} (${element.id}).`,
      },
    })

    comparisons += 1
    const matched = element.value === target
    const outcome = matched
      ? ("eq" as const)
      : element.value < target
        ? ("lt" as const)
        : ("gt" as const)

    yield context.record({
      type: "element.compare",
      locationKey: "compact.compare",
      metricDeltas: { comparisons: 1 },
      payload: {
        leftIndex: read,
        rightIndex: read,
        leftValue: element.value,
        rightValue: target,
        outcome,
      },
      explanation: {
        key: "element.compare",
        summary: matched
          ? `A[${read}] (${element.value}) == ${target} -> mark for removal; hold W = ${write}.`
          : `A[${read}] (${element.value}) != ${target} -> retain at destination W = ${write}.`,
      },
    })

    if (matched) {
      const removedEvt = context.record({
        type: "deletion.element.removed",
        locationKey: "compact.compare",
        metricDeltas: { removedElements: 1 },
        payload: {
          index: read,
          element,
          mode: "all",
          removedCount: removedRecords.length + 1,
        },
      })
      yield removedEvt
      removedRecords.push({
        element,
        originalIndex: read,
        removedAtStep: removedEvt.stepIndex,
      })
      continue
    }

    if (write !== read) {
      const prevDestSlot = workingSlots[write]
      const prevDestVal =
        prevDestSlot && prevDestSlot.kind === "occupied"
          ? prevDestSlot.element.value
          : 0

      workingSlots[write] = cloneArraySlot(slot)
      compactionWrites += 1

      yield context.record({
        type: "element.write",
        locationKey: "compact.write",
        metricDeltas: { writes: 1, compactionWrites: 1 },
        payload: {
          index: write,
          previousValue: prevDestVal,
          nextValue: element.value,
          itemId: element.id,
          initialIndex: element.initialIndex,
        },
        explanation: {
          key: "element.write",
          summary: `Write retained A[${write}] <- ${element.value} (preserving ${element.id}).`,
        },
      })
    }

    const nextWrite = write + 1
    yield context.record({
      type: "element.compacted",
      locationKey: "compact.advance",
      payload: {
        fromIndex: read,
        toIndex: write,
        element,
        writePointerAfter: nextWrite,
      },
      explanation: {
        key: "element.compacted",
        summary:
          write === read
            ? `Retain ${element.value} in place at [${write}] (W == R, zero write) and advance W -> ${nextWrite}.`
            : `Compacted ${element.value} into [${write}] and advance W -> ${nextWrite}.`,
      },
    })

    write = nextWrite
    yield context.record({
      type: "pointer.move",
      locationKey: "compact.advance",
      payload: {
        name: "write",
        index: write,
        role: "secondary",
      },
      explanation: {
        key: "pointer.move",
        summary: `Write pointer W = ${write}.`,
      },
    })
  }

  let slotClears = 0
  let lengthUpdates = 0

  if (write < length) {
    for (let i = write; i < length; i++) {
      context.checkCancelled()
      const slot = workingSlots[i]
      const prevVal =
        slot && slot.kind === "occupied" ? slot.element.value : null
      const prevId = slot && slot.kind === "occupied" ? slot.element.id : null
      workingSlots[i] = { kind: "empty" }
      slotClears += 1

      yield context.record({
        type: "slot.cleared",
        locationKey: "clear.slot",
        metricDeltas: { slotClears: 1 },
        payload: {
          index: i,
          previousValue: prevVal,
          previousId: prevId,
          remainingToClear: length - 1 - i,
        },
        explanation: {
          key: "slot.cleared",
          summary: `Clear trailing slot A[${i}] = EMPTY (${i - write + 1}/${length - write}).`,
        },
      })
    }

    lengthUpdates = 1
    yield context.record({
      type: "array.length.updated",
      locationKey: "update.length",
      metricDeltas: { lengthUpdates: 1 },
      payload: {
        previousLength: length,
        nextLength: write,
        capacity: workingSlots.length,
      },
    })
  }

  return {
    reads,
    comparisons,
    compactionWrites,
    slotClears,
    lengthUpdates,
    removedRecords,
    nextLength: write,
  }
}

export interface RepeatedVsCompactionRow {
  target: number
  length: number
  repeatedComparisons: number
  repeatedReads: number
  repeatedWrites: number
  repeatedShifts: number
  repeatedClears: number
  compactionComparisons: number
  compactionReads: number
  compactionWrites: number
  compactionClears: number
  removedCount: number
  remainingLength: number
  resultArray: number[]
  writeReductionPercent: number
}

/**
 * Computes exact deterministic operation counts comparing naive repeated indexed
 * deletion (cursor re-checking current index after each removal) vs. canonical
 * read/write single-pass stable compaction, with shrinking disabled.
 */
export function compareRepeatedDeletionVsCompaction(
  values: readonly number[],
  target: number,
): RepeatedVsCompactionRow {
  const n = values.length

  // A. Naive repeated indexed deletion scanning left-to-right
  const repArr = [...values]
  let repLen = n
  let repComparisons = 0
  let repReads = 0
  let repWrites = 0
  let repShifts = 0
  let repClears = 0
  let i = 0
  while (i < repLen) {
    repReads += 1
    repComparisons += 1
    if (repArr[i] === target) {
      // Remove at i with canonical indexed deletion (extra removed read + left shifts + tail clear)
      repReads += 1
      for (let j = i; j < repLen - 1; j++) {
        repReads += 1
        repArr[j] = repArr[j + 1]!
        repWrites += 1
        repShifts += 1
      }
      repArr.pop()
      repLen -= 1
      repClears += 1
    } else {
      i += 1
    }
  }

  // B. Single-pass stable compaction
  let write = 0
  let cmpReads = 0
  let cmpComparisons = 0
  let cmpWrites = 0
  const cmpArr: number[] = [...values]
  for (let read = 0; read < n; read++) {
    cmpReads += 1
    cmpComparisons += 1
    const v = cmpArr[read]!
    if (v === target) {
      continue
    }
    if (write !== read) {
      cmpArr[write] = v
      cmpWrites += 1
    }
    write += 1
  }
  const cmpClears = n - write
  const resultArray = cmpArr.slice(0, write)

  const writeReductionPercent =
    repWrites === 0
      ? 0
      : Math.max(0, Number((((repWrites - cmpWrites) / repWrites) * 100).toFixed(1)))

  return {
    target,
    length: n,
    repeatedComparisons: repComparisons,
    repeatedReads: repReads,
    repeatedWrites: repWrites,
    repeatedShifts: repShifts,
    repeatedClears: repClears,
    compactionComparisons: cmpComparisons,
    compactionReads: cmpReads,
    compactionWrites: cmpWrites,
    compactionClears: cmpClears,
    removedCount: cmpClears,
    remainingLength: write,
    resultArray,
    writeReductionPercent,
  }
}
