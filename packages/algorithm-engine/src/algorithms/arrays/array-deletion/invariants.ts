import type {
  ArrayItemState,
  MetricCounts,
} from "../../../core/contracts"
import type { ArraySlot } from "../../../structures/arrays/array-storage"

export interface DeletionInvariantReport {
  logicalLengthValid: boolean
  survivingOrderPreserved: boolean
  survivingIdentitiesPreserved: boolean
  trailingSlotsCleared: boolean
  capacityRespected: boolean
  allPassed: boolean
  violations: string[]
}

export function verifyArrayDeletionInvariants(params: {
  initialItems: readonly ArrayItemState[]
  finalSlots: readonly ArraySlot[]
  finalLogicalLength: number
  finalCapacity: number
  expectedValues: readonly number[]
  expectedRemovedIds: ReadonlySet<string>
  metrics: Readonly<MetricCounts>
  storageMode: "fixed" | "dynamic"
  originalCapacity: number
}): DeletionInvariantReport {
  const violations: string[] = []
  const {
    initialItems,
    finalSlots,
    finalLogicalLength,
    finalCapacity,
    expectedValues,
    expectedRemovedIds,
    metrics,
    storageMode,
    originalCapacity,
  } = params

  const logicalLengthValid =
    finalLogicalLength === expectedValues.length &&
    finalLogicalLength <= finalCapacity &&
    finalSlots.length === finalCapacity
  if (!logicalLengthValid) {
    violations.push(
      `Expected length=${expectedValues.length} <= capacity=${finalCapacity} with slots.length=${finalCapacity}, got len=${finalLogicalLength}, slots=${finalSlots.length}.`,
    )
  }

  let trailingSlotsCleared = true
  for (let i = finalLogicalLength; i < finalSlots.length; i++) {
    if (finalSlots[i]?.kind !== "empty") {
      trailingSlotsCleared = false
      violations.push(
        `Trailing slot [${i}] >= logicalLength (${finalLogicalLength}) was not cleared to EMPTY.`,
      )
      break
    }
  }

  const survivingExpectedItems = initialItems.filter(
    (item) => !expectedRemovedIds.has(item.id),
  )

  let survivingOrderPreserved = survivingExpectedItems.length === finalLogicalLength
  let survivingIdentitiesPreserved = survivingOrderPreserved
  if (survivingOrderPreserved) {
    for (let i = 0; i < finalLogicalLength; i++) {
      const slot = finalSlots[i]
      const expectedItem = survivingExpectedItems[i]
      if (!slot || slot.kind !== "occupied" || !expectedItem) {
        survivingOrderPreserved = false
        survivingIdentitiesPreserved = false
        violations.push(`Missing occupied surviving item at index [${i}].`)
        break
      }
      if (slot.element.value !== expectedValues[i]) {
        survivingOrderPreserved = false
        violations.push(
          `Value mismatch at [${i}]: expected ${expectedValues[i]}, got ${slot.element.value}.`,
        )
      }
      if (slot.element.id !== expectedItem.id) {
        survivingIdentitiesPreserved = false
        violations.push(
          `Identity mismatch at [${i}]: expected ${expectedItem.id}, got ${slot.element.id}.`,
        )
      }
    }
  } else {
    violations.push(
      `Expected ${survivingExpectedItems.length} surviving items, got ${finalLogicalLength}.`,
    )
  }

  const capacityRespected =
    storageMode === "fixed" ? finalCapacity === originalCapacity : finalCapacity >= finalLogicalLength
  if (!capacityRespected) {
    violations.push(
      `Capacity invariant violated: mode=${storageMode}, original=${originalCapacity}, final=${finalCapacity}.`,
    )
  }

  const readBreakdownSum =
    metrics.searchReads +
    metrics.removedElementReads +
    metrics.shiftReads +
    metrics.compactionReads +
    metrics.relocationReads
  if (readBreakdownSum !== metrics.reads) {
    violations.push(
      `Total reads (${metrics.reads}) does not match breakdown sum (${readBreakdownSum}).`,
    )
  }

  const writeBreakdownSum =
    metrics.shiftWrites + metrics.compactionWrites + metrics.relocationWrites
  if (writeBreakdownSum !== metrics.writes) {
    violations.push(
      `Total writes (${metrics.writes}) does not match breakdown sum (${writeBreakdownSum}).`,
    )
  }

  return {
    logicalLengthValid,
    survivingOrderPreserved,
    survivingIdentitiesPreserved,
    trailingSlotsCleared,
    capacityRespected,
    allPassed: violations.length === 0,
    violations,
  }
}
