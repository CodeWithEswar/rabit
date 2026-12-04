import type { ArrayItemState, MetricCounts } from "../../../core/contracts"
import type {
  RotationDirection,
  RotationStrategy,
} from "../../../structures/arrays/array-rotation-state"
import type { ArraySlot } from "../../../structures/arrays/array-storage"
import { computeGcd } from "../../../structures/math/gcd"
import { normalizeRotationParameters } from "./normalization"

/**
 * Independent reference slicing oracle for property-based and fixture tests.
 */
export function referenceRotateArray<T>(
  items: readonly T[],
  distance: number,
  direction: RotationDirection,
): T[] {
  const n = items.length
  if (n <= 1) return [...items]
  const k = ((distance % n) + n) % n
  if (k === 0) return [...items]
  const d = direction === "left" ? k : ((n - k) % n + n) % n
  return [...items.slice(d), ...items.slice(0, d)]
}

export interface RotationInvariantReport {
  logicalLengthPreserved: boolean
  capacityPreserved: boolean
  trailingSlotsEmpty: boolean
  valuesRotatedCorrectly: boolean
  identitiesRotatedCorrectly: boolean
  inputPreservedForAuxBuffer: boolean
  metricsConserved: boolean
  allPassed: boolean
  violations: string[]
}

export function verifyArrayRotationInvariants(params: {
  initialItems: readonly ArrayItemState[]
  finalSlots: readonly ArraySlot[]
  inputSlotsAfter?: readonly ArraySlot[]
  logicalLength: number
  capacity: number
  distance: number
  direction: RotationDirection
  strategy: RotationStrategy
  metrics: Readonly<MetricCounts>
}): RotationInvariantReport {
  const {
    initialItems,
    finalSlots,
    inputSlotsAfter,
    logicalLength,
    capacity,
    distance,
    direction,
    strategy,
    metrics,
  } = params

  const violations: string[] = []
  const expectedItems = referenceRotateArray(initialItems, distance, direction)
  const norm = normalizeRotationParameters({
    length: logicalLength,
    distance,
    direction,
  })

  const logicalLengthPreserved =
    initialItems.length === logicalLength &&
    logicalLength <= capacity &&
    finalSlots.length === capacity
  const capacityPreserved = finalSlots.length === capacity
  if (!logicalLengthPreserved) {
    violations.push(
      `Length/capacity mismatch: len=${logicalLength}, cap=${capacity}, slots=${finalSlots.length}.`,
    )
  }

  let trailingSlotsEmpty = true
  for (let i = logicalLength; i < finalSlots.length; i++) {
    if (finalSlots[i]?.kind !== "empty") {
      trailingSlotsEmpty = false
      violations.push(`Trailing capacity slot [${i}] was not EMPTY.`)
      break
    }
  }

  let valuesRotatedCorrectly = true
  let identitiesRotatedCorrectly = true
  for (let i = 0; i < logicalLength; i++) {
    const slot = finalSlots[i]
    const exp = expectedItems[i]!
    if (slot?.kind !== "occupied") {
      valuesRotatedCorrectly = false
      identitiesRotatedCorrectly = false
      violations.push(`Logical slot [${i}] is empty after rotation.`)
      break
    }
    if (slot.element.value !== exp.value) {
      valuesRotatedCorrectly = false
      violations.push(
        `Value mismatch at [${i}]: expected ${exp.value}, got ${slot.element.value}.`,
      )
    }
    if (slot.element.id !== exp.id) {
      identitiesRotatedCorrectly = false
      violations.push(
        `Element ID mismatch at [${i}]: expected ${exp.id}, got ${slot.element.id}.`,
      )
    }
  }

  let inputPreservedForAuxBuffer = true
  if (strategy === "auxiliary-buffer" && inputSlotsAfter) {
    for (let i = 0; i < logicalLength; i++) {
      const slot = inputSlotsAfter[i]
      const orig = initialItems[i]!
      if (
        slot?.kind !== "occupied" ||
        slot.element.value !== orig.value ||
        slot.element.id !== orig.id
      ) {
        inputPreservedForAuxBuffer = false
        violations.push(`Auxiliary-buffer strategy mutated input slot [${i}].`)
        break
      }
    }
  }

  let metricsConserved = true
  if (norm.isNoOp) {
    if (
      metrics.reads !== 0 ||
      metrics.writes !== 0 ||
      metrics.swaps !== 0 ||
      metrics.outputWrites !== 0 ||
      metrics.allocationCount !== 0 ||
      metrics.gcdRemainderOperations !== 0
    ) {
      metricsConserved = false
      violations.push(
        `No-op rotation emitted unexpected operations: reads=${metrics.reads}, writes=${metrics.writes}, swaps=${metrics.swaps}, allocs=${metrics.allocationCount}, gcd=${metrics.gcdRemainderOperations}.`,
      )
    }
  } else if (strategy === "repeated-shift") {
    const n = logicalLength
    const k = norm.normalizedDistance
    if (
      metrics.shifts !== k ||
      metrics.reads !== n * k ||
      metrics.writes !== n * k ||
      metrics.internalMovements !== k * (n - 1) ||
      metrics.wraparoundWrites !== k ||
      metrics.tempAssignments !== k ||
      metrics.swaps !== 0
    ) {
      metricsConserved = false
      violations.push(
        `Repeated-shift metric conservation failed (n=${n}, k=${k}).`,
      )
    }
  } else if (strategy === "auxiliary-buffer") {
    const n = logicalLength
    if (
      metrics.reads !== n ||
      metrics.writes !== 0 ||
      metrics.outputWrites !== n ||
      metrics.outputCopies !== n ||
      metrics.indexMappings !== n ||
      metrics.moduloEvaluations !== n ||
      metrics.allocationCount !== 1 ||
      metrics.swaps !== 0
    ) {
      metricsConserved = false
      violations.push(
        `Auxiliary-buffer metric conservation failed (n=${n}, reads=${metrics.reads}, outWrites=${metrics.outputWrites}).`,
      )
    }
  } else if (strategy === "reversal") {
    const n = logicalLength
    const k = norm.normalizedDistance
    const expectedSwaps =
      Math.floor(k / 2) + Math.floor((n - k) / 2) + Math.floor(n / 2)
    if (
      metrics.reversalPhases !== 3 ||
      metrics.swaps !== expectedSwaps ||
      metrics.reads !== 2 * expectedSwaps ||
      metrics.writes !== 2 * expectedSwaps ||
      metrics.tempAssignments !== expectedSwaps ||
      metrics.pointerUpdates !== 2 * expectedSwaps ||
      metrics.conditionEvaluations !== expectedSwaps + 3
    ) {
      metricsConserved = false
      violations.push(
        `Reversal metric conservation failed: expected swaps=${expectedSwaps}, ptrUpdates=${2 * expectedSwaps}, cond=${expectedSwaps + 3}; got swaps=${metrics.swaps}, ptrUpdates=${metrics.pointerUpdates}, cond=${metrics.conditionEvaluations}.`,
      )
    }
  } else if (strategy === "juggling") {
    const n = logicalLength
    const d = norm.effectiveLeftDistance
    const g = computeGcd(n, d)
    if (
      metrics.completedCycles !== g ||
      metrics.tempAssignments !== g ||
      metrics.internalMovements !== n - g ||
      metrics.reads !== n ||
      metrics.writes !== n ||
      metrics.cycleNextCalculations !== n ||
      metrics.cycleClosureChecks !== n ||
      metrics.swaps !== 0
    ) {
      metricsConserved = false
      violations.push(
        `Juggling metric conservation failed for (n=${n}, d=${d}, g=${g}).`,
      )
    }
  }

  return {
    logicalLengthPreserved,
    capacityPreserved,
    trailingSlotsEmpty,
    valuesRotatedCorrectly,
    identitiesRotatedCorrectly,
    inputPreservedForAuxBuffer,
    metricsConserved,
    allPassed:
      logicalLengthPreserved &&
      capacityPreserved &&
      trailingSlotsEmpty &&
      valuesRotatedCorrectly &&
      identitiesRotatedCorrectly &&
      inputPreservedForAuxBuffer &&
      metricsConserved,
    violations,
  }
}
