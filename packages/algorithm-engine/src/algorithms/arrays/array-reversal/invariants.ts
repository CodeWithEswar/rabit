import type { ArrayItemState, MetricCounts } from "../../../core/contracts"
import type { ReversalStrategy } from "../../../structures/arrays/array-reversal-state"
import type { ArraySlot } from "../../../structures/arrays/array-storage"

export interface ReversalInvariantReport {
  logicalLengthPreserved: boolean
  outsideRangePreserved: boolean
  subrangeValuesReversed: boolean
  subrangeIdentitiesReversed: boolean
  trailingSlotsEmpty: boolean
  metricsConserved: boolean
  allPassed: boolean
  violations: string[]
}

export function verifyArrayReversalInvariants(params: {
  initialItems: readonly ArrayItemState[]
  finalSlots: readonly ArraySlot[]
  inputSlotsAfter?: readonly ArraySlot[]
  logicalLength: number
  capacity: number
  start: number
  end: number
  strategy: ReversalStrategy
  metrics: Readonly<MetricCounts>
}): ReversalInvariantReport {
  const {
    initialItems,
    finalSlots,
    inputSlotsAfter,
    logicalLength,
    capacity,
    start,
    end,
    strategy,
    metrics,
  } = params
  const violations: string[] = []

  const logicalLengthPreserved =
    initialItems.length === logicalLength &&
    logicalLength <= capacity &&
    finalSlots.length === capacity
  if (!logicalLengthPreserved) {
    violations.push(
      `Expected logicalLength=${initialItems.length} <= capacity=${capacity} and finalSlots=${capacity}, got len=${logicalLength}, slots=${finalSlots.length}.`,
    )
  }

  let trailingSlotsEmpty = true
  for (let i = logicalLength; i < finalSlots.length; i++) {
    if (finalSlots[i]?.kind !== "empty") {
      trailingSlotsEmpty = false
      violations.push(
        `Trailing capacity slot [${i}] >= logicalLength (${logicalLength}) is not EMPTY.`,
      )
      break
    }
  }

  let outsideRangePreserved = true
  let subrangeValuesReversed = true
  let subrangeIdentitiesReversed = true

  for (let i = 0; i < logicalLength; i++) {
    const slot = finalSlots[i]
    if (slot?.kind !== "occupied") {
      outsideRangePreserved = false
      subrangeValuesReversed = false
      subrangeIdentitiesReversed = false
      violations.push(`Logical slot [${i}] must be occupied after reversal.`)
      break
    }
    const inRange = end >= start && i >= start && i <= end
    const expectedSourceIndex = inRange ? start + end - i : i
    const expectedItem = initialItems[expectedSourceIndex]!
    if (inRange) {
      if (slot.element.value !== expectedItem.value) {
        subrangeValuesReversed = false
        violations.push(
          `Reversed value mismatch at [${i}]: expected ${expectedItem.value}, got ${slot.element.value}.`,
        )
      }
      if (slot.element.id !== expectedItem.id) {
        subrangeIdentitiesReversed = false
        violations.push(
          `Reversed identity mismatch at [${i}]: expected ${expectedItem.id}, got ${slot.element.id}.`,
        )
      }
    } else {
      if (
        slot.element.value !== expectedItem.value ||
        slot.element.id !== expectedItem.id
      ) {
        outsideRangePreserved = false
        violations.push(
          `Outside-range index [${i}] mutated: expected (${expectedItem.id}, ${expectedItem.value}), got (${slot.element.id}, ${slot.element.value}).`,
        )
      }
    }
  }

  if (strategy === "out-of-place" && inputSlotsAfter) {
    for (let i = 0; i < logicalLength; i++) {
      const origSlot = inputSlotsAfter[i]
      const expected = initialItems[i]!
      if (
        origSlot?.kind !== "occupied" ||
        origSlot.element.value !== expected.value ||
        origSlot.element.id !== expected.id
      ) {
        outsideRangePreserved = false
        violations.push(
          `Out-of-place reversal mutated original input slot [${i}].`,
        )
        break
      }
    }
  }

  const spanLength = logicalLength === 0 || end < start ? 0 : end - start + 1
  const expectedSwaps = Math.floor(spanLength / 2)
  let metricsConserved = true

  if (strategy === "out-of-place") {
    if (
      metrics.swaps !== 0 ||
      metrics.writes !== 0 ||
      metrics.reads !== logicalLength ||
      metrics.auxiliaryWrites !== logicalLength ||
      metrics.recursiveCalls !== 0
    ) {
      metricsConserved = false
      violations.push(
        `Out-of-place metric conservation failed (swaps=${metrics.swaps}, writes=${metrics.writes}, reads=${metrics.reads}, auxWrites=${metrics.auxiliaryWrites}, recursiveCalls=${metrics.recursiveCalls}).`,
      )
    }
  } else {
    if (
      metrics.swaps !== expectedSwaps ||
      metrics.reads !== expectedSwaps * 2 ||
      metrics.writes !== expectedSwaps * 2 ||
      metrics.tempAssignments !== expectedSwaps ||
      metrics.auxiliaryWrites !== 0
    ) {
      metricsConserved = false
      violations.push(
        `In-place metric conservation failed for m=${spanLength}: expected swaps=${expectedSwaps}, reads=${expectedSwaps * 2}, writes=${expectedSwaps * 2}; got swaps=${metrics.swaps}, reads=${metrics.reads}, writes=${metrics.writes}, temp=${metrics.tempAssignments}.`,
      )
    }
    if (strategy === "iterative" && metrics.recursiveCalls !== 0) {
      metricsConserved = false
      violations.push(
        `Iterative strategy recorded recursiveCalls=${metrics.recursiveCalls} instead of 0.`,
      )
    }
    if (
      strategy === "recursive" &&
      metrics.recursiveCalls !== expectedSwaps + 1
    ) {
      metricsConserved = false
      violations.push(
        `Recursive strategy expected ${expectedSwaps + 1} recursiveCalls, got ${metrics.recursiveCalls}.`,
      )
    }
  }

  return {
    logicalLengthPreserved,
    outsideRangePreserved,
    subrangeValuesReversed,
    subrangeIdentitiesReversed,
    trailingSlotsEmpty,
    metricsConserved,
    allPassed:
      logicalLengthPreserved &&
      outsideRangePreserved &&
      subrangeValuesReversed &&
      subrangeIdentitiesReversed &&
      trailingSlotsEmpty &&
      metricsConserved,
    violations,
  }
}
