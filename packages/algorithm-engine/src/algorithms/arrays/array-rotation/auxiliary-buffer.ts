import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  createEmptySlots,
  type ArraySlot,
} from "../../../structures/arrays/array-storage"
import { positiveModulo } from "../../../structures/math/positive-modulo"

export interface AuxiliaryBufferRotationResult {
  outputSlots: ArraySlot[]
  reads: number
  outputWrites: number
  outputCopies: number
  outputAllocations: number
  outputCapacity: number
  indexMappings: number
  moduloEvaluations: number
}

/**
 * Allocates separate output storage B[C] and fills B[i] = A[(i + d) mod n], preserving input A untouched.
 */
export function* runAuxiliaryBufferRotation(params: {
  inputSlots: readonly ArraySlot[]
  logicalLength: number
  capacity: number
  effectiveLeftDistance: number
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, AuxiliaryBufferRotationResult, void> {
  const {
    inputSlots,
    logicalLength: n,
    capacity,
    effectiveLeftDistance: d,
    context,
  } = params

  const outputSlots = createEmptySlots(capacity)
  yield context.record({
    type: "memory.allocate",
    locationKey: "output.allocate",
    metricDeltas: { allocationCount: 1 },
    payload: {
      blockId: "rotation-output-buffer",
      label: `Output buffer B[${capacity}]`,
      units: capacity,
      category: "logical-auxiliary",
      description: `Allocated auxiliary buffer B[${capacity}] for out-of-place cyclic rotation.`,
    },
  })

  let reads = 0
  let outputWrites = 0
  let indexMappings = 0
  let moduloEvaluations = 0

  for (let i = 0; i < n; i++) {
    const sourceIndex = positiveModulo(i + d, n)
    const wrapped = i + d >= n
    indexMappings += 1
    moduloEvaluations += 1

    yield context.record({
      type: "rotation.mapping.calculated",
      locationKey: "output.map-source",
      metricDeltas: { indexMappings: 1, moduloEvaluations: 1 },
      payload: {
        destinationIndex: i,
        sourceIndex,
        effectiveLeftDistance: d,
        length: n,
        wrapped,
      },
    })

    const srcSlot = inputSlots[sourceIndex]
    if (srcSlot?.kind !== "occupied") {
      throw new Error(`Expected occupied input slot at [${sourceIndex}].`)
    }
    const copied = { ...srcSlot.element }
    reads += 1
    yield context.record({
      type: "element.read",
      locationKey: "output.map-source",
      metricDeltas: { reads: 1 },
      payload: {
        index: sourceIndex,
        value: copied.value,
      },
    })

    outputSlots[i] = { kind: "occupied", element: copied }
    outputWrites += 1
    yield context.record({
      type: "element.write",
      locationKey: "output.write",
      metricDeltas: {
        outputWrites: 1,
        auxiliaryWrites: 1,
        outputCopies: 1,
        finalizedElements: 1,
      },
      payload: {
        index: i,
        previousValue: 0,
        nextValue: copied.value,
        itemId: copied.id,
        initialIndex: copied.initialIndex,
      },
    })
  }

  return {
    outputSlots,
    reads,
    outputWrites,
    outputCopies: outputWrites,
    outputAllocations: 1,
    outputCapacity: capacity,
    indexMappings,
    moduloEvaluations,
  }
}
