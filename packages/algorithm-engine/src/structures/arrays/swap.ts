import type { ExecutionContextInterface } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type { ArraySlot } from "./array-storage"

export interface SwapLocationKeys {
  captureTemp: string
  readRight: string
  writeLeft: string
  writeRight: string
  complete: string
}

export const DEFAULT_SWAP_LOCATION_KEYS: SwapLocationKeys = {
  captureTemp: "swap.capture",
  readRight: "swap.read-right",
  writeLeft: "swap.write-left",
  writeRight: "swap.write-right",
  complete: "swap.complete",
}

/**
 * Pure two-slot swap preserving occupied element identity and throwing if either slot is empty.
 */
export function swapArraySlots(
  slots: ArraySlot[],
  left: number,
  right: number,
): boolean {
  if (left === right) return false
  const leftSlot = slots[left]
  const rightSlot = slots[right]
  if (leftSlot?.kind !== "occupied" || rightSlot?.kind !== "occupied") {
    throw new Error(
      `Cannot swap unoccupied array slots at indices ${left} and ${right}.`,
    )
  }
  slots[left] = { kind: "occupied", element: { ...rightSlot.element } }
  slots[right] = { kind: "occupied", element: { ...leftSlot.element } }
  return true
}

export interface SwapWithTraceResult {
  swapped: boolean
  reads: number
  writes: number
  tempAssignments: number
  leftValue: number | null
  rightValue: number | null
}

/**
 * Emits an explicit three-step swap sequence:
 *   1. temp <- A[left]      (+1 read, +1 tempAssignment)
 *   2. read A[right]        (+1 read)
 *   3. A[left] <- A[right]  (+1 write)
 *   4. A[right] <- temp     (+1 write)
 *   5. swap completed       (+1 swap, no extra reads/writes)
 */
export function* swapSlotsWithTrace(params: {
  slots: ArraySlot[]
  left: number
  right: number
  context: ExecutionContextInterface<ExecutionEvent>
  swapNumber: number
  totalSwaps: number
  locationKeys?: Partial<SwapLocationKeys>
  emitStepEvents?: boolean
}): Generator<ExecutionEvent, SwapWithTraceResult, void> {
  const {
    slots,
    left,
    right,
    context,
    swapNumber,
    totalSwaps,
    emitStepEvents = true,
  } = params
  const keys: SwapLocationKeys = {
    ...DEFAULT_SWAP_LOCATION_KEYS,
    ...params.locationKeys,
  }

  if (left === right) {
    return {
      swapped: false,
      reads: 0,
      writes: 0,
      tempAssignments: 0,
      leftValue: null,
      rightValue: null,
    }
  }

  const leftSlot = slots[left]
  const rightSlot = slots[right]
  if (leftSlot?.kind !== "occupied" || rightSlot?.kind !== "occupied") {
    throw new Error(
      `Cannot swap unoccupied array slots at indices ${left} and ${right}.`,
    )
  }

  const leftElement = { ...leftSlot.element }
  const rightElement = { ...rightSlot.element }

  if (emitStepEvents) {
    yield context.record({
      type: "element.read",
      locationKey: keys.captureTemp,
      metricDeltas: { reads: 1 },
      payload: {
        index: left,
        value: leftElement.value,
      },
      explanation: {
        key: "reversal.swap.capture",
        summary: `Capture A[${left}] = ${leftElement.value} into temp.`,
        detail: `Read index ${left} before overwriting A[${left}] with A[${right}].`,
      },
    })

    yield context.record({
      type: "variable.set",
      locationKey: keys.captureTemp,
      metricDeltas: { tempAssignments: 1 },
      payload: {
        name: "temp",
        value: leftElement.value,
        scope: "local",
      },
      explanation: {
        key: "reversal.swap.temp",
        summary: `temp <- ${leftElement.value} (preserving element identity ${leftElement.id}).`,
      },
    })

    yield context.record({
      type: "element.read",
      locationKey: keys.readRight,
      metricDeltas: { reads: 1 },
      payload: {
        index: right,
        value: rightElement.value,
      },
      explanation: {
        key: "reversal.swap.read-right",
        summary: `Read A[${right}] = ${rightElement.value} for left-slot assignment.`,
      },
    })
  }

  // Physically copy right element into left slot first (temporary duplicate reference is authentic!)
  slots[left] = { kind: "occupied", element: { ...rightElement } }

  if (emitStepEvents) {
    yield context.record({
      type: "element.write",
      locationKey: keys.writeLeft,
      metricDeltas: { writes: 1 },
      payload: {
        index: left,
        previousValue: leftElement.value,
        nextValue: rightElement.value,
        itemId: rightElement.id,
        initialIndex: rightElement.initialIndex,
      },
      explanation: {
        key: "reversal.swap.write-left",
        summary: `Write A[${left}] <- A[${right}] (${rightElement.value}).`,
        detail: `A[${left}] now holds ${rightElement.value}; A[${right}] is temporarily duplicated until temp is stored.`,
      },
    })
  }

  // Write saved temp into right slot
  slots[right] = { kind: "occupied", element: { ...leftElement } }

  if (emitStepEvents) {
    yield context.record({
      type: "element.write",
      locationKey: keys.writeRight,
      metricDeltas: { writes: 1 },
      payload: {
        index: right,
        previousValue: rightElement.value,
        nextValue: leftElement.value,
        itemId: leftElement.id,
        initialIndex: leftElement.initialIndex,
      },
      explanation: {
        key: "reversal.swap.write-right",
        summary: `Write A[${right}] <- temp (${leftElement.value}).`,
        detail: `Completes the exchange of A[${left}] and A[${right}] with stable identities.`,
      },
    })

    yield context.record({
      type: "element.swap.completed",
      locationKey: keys.complete,
      metricDeltas: { swaps: 1 },
      payload: {
        leftIndex: left,
        rightIndex: right,
        leftValue: rightElement.value,
        rightValue: leftElement.value,
        swapNumber,
        totalSwaps,
      },
      explanation: {
        key: "reversal.swap.completed",
        summary: `Completed swap ${swapNumber}/${totalSwaps}: A[${left}] <-> A[${right}] -> (${rightElement.value}, ${leftElement.value}).`,
      },
    })
  } else {
    yield context.record({
      type: "element.swap",
      locationKey: keys.complete,
      metricDeltas: { reads: 2, writes: 2, tempAssignments: 1, swaps: 1 },
      payload: {
        leftIndex: left,
        rightIndex: right,
        leftValue: leftElement.value,
        rightValue: rightElement.value,
      },
    })
  }

  return {
    swapped: true,
    reads: 2,
    writes: 2,
    tempAssignments: 1,
    leftValue: rightElement.value,
    rightValue: leftElement.value,
  }
}
