import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  createEmptySlots,
  type ArraySlot,
} from "../../../structures/arrays/array-storage"

export interface OutOfPlaceReversalResult {
  outputSlots: ArraySlot[]
  reads: number
  auxiliaryWrites: number
  outputCopies: number
  finalizedIndices: number[]
}

/**
 * Out-of-place reversal copying elements into a full-capacity auxiliary array B
 * using B[i] = A[source] where source = start + end - i inside [start, end], preserving A intact.
 */
export function* runOutOfPlaceArrayReversal(params: {
  inputSlots: readonly ArraySlot[]
  logicalLength: number
  capacity: number
  start: number
  end: number
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, OutOfPlaceReversalResult, void> {
  const { inputSlots, logicalLength, capacity, start, end, context } = params
  const outputSlots = createEmptySlots(capacity)

  yield context.record({
    type: "memory.allocate",
    locationKey: "output.allocate",
    payload: {
      blockId: "reversal-output-buffer",
      label: `Output buffer B[${capacity}]`,
      units: capacity,
      category: "logical-auxiliary",
      description: `Educational auxiliary buffer B holding up to ${capacity} slots while preserving input A.`,
    },
  })

  yield context.record({
    type: "reversal.output.allocated",
    locationKey: "output.allocate",
    payload: {
      capacity,
      logicalLength,
    },
    explanation: {
      key: "reversal.output.allocated",
      summary: `Allocated output buffer B[${capacity}] for ${logicalLength} element(s).`,
    },
  })

  let reads = 0
  let auxiliaryWrites = 0
  let outputCopies = 0
  const finalized: number[] = []

  for (let i = 0; i < logicalLength; i++) {
    const inRange = i >= start && i <= end
    const sourceIndex = inRange ? start + end - i : i

    yield context.record({
      type: "reversal.source.mapped",
      locationKey: "output.map-source",
      metricDeltas: { pointerUpdates: 1 },
      payload: {
        outputIndex: i,
        sourceIndex,
        inRange,
        start,
        end,
      },
      explanation: {
        key: "reversal.output.map",
        summary: inRange
          ? `Reflect index ${i} inside [${start}..${end}] -> source = ${start} + ${end} - ${i} = ${sourceIndex}.`
          : `Preserve outside index ${i} -> source = ${i}.`,
      },
    })

    const srcSlot = inputSlots[sourceIndex]
    if (srcSlot?.kind !== "occupied") {
      throw new Error(
        `Out-of-place reversal encountered empty input slot at source index ${sourceIndex}.`,
      )
    }

    const copiedElement = { ...srcSlot.element }
    reads += 1
    yield context.record({
      type: "element.read",
      locationKey: "output.map-source",
      metricDeltas: { reads: 1 },
      payload: {
        index: sourceIndex,
        value: copiedElement.value,
      },
      explanation: {
        key: "reversal.output.read",
        summary: `Read A[${sourceIndex}] = ${copiedElement.value}.`,
      },
    })

    outputSlots[i] = { kind: "occupied", element: copiedElement }
    auxiliaryWrites += 1
    outputCopies += 1
    finalized.push(i)

    yield context.record({
      type: "reversal.output.written",
      locationKey: "output.write",
      metricDeltas: {
        auxiliaryWrites: 1,
        outputCopies: 1,
        finalizedElements: 1,
      },
      payload: {
        outputIndex: i,
        sourceIndex,
        element: copiedElement,
        value: copiedElement.value,
      },
      explanation: {
        key: "reversal.output.write",
        summary: `Copy A[${sourceIndex}] (${copiedElement.value}, id=${copiedElement.id}) into B[${i}].`,
      },
    })
  }

  return {
    outputSlots,
    reads,
    auxiliaryWrites,
    outputCopies,
    finalizedIndices: finalized,
  }
}
