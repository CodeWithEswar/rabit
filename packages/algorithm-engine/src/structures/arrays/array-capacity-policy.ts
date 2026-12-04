import {
  ARRAY_STORAGE_LIMITS,
  computeGeometricExpansionCapacity,
  computeQuarterFullShrinkCapacity,
  type ArrayStorageMode,
  type CapacityShrinkDecision,
  type ShrinkPolicy,
} from "./array-storage"

export interface CapacityPolicyStep {
  operationIndex: number
  kind: "append" | "delete-last"
  oldLength: number
  newLength: number
  oldCapacity: number
  newCapacity: number
  resized: boolean
  resizeDirection: "none" | "expand" | "shrink"
  relocationCopies: number
  elementWrites: number
  slotClears: number
}

export interface CapacitySimulationSummary {
  initialCapacity: number
  finalLength: number
  finalCapacity: number
  allocations: number
  expansions: number
  shrinks: number
  totalRelocationCopies: number
  totalElementWrites: number
  totalSlotClears: number
  steps: CapacityPolicyStep[]
}

export function evaluateDeletionShrinkPolicy(
  logicalLength: number,
  capacity: number,
  storageMode: ArrayStorageMode,
  shrinkPolicy: ShrinkPolicy,
): CapacityShrinkDecision {
  return computeQuarterFullShrinkCapacity(
    logicalLength,
    capacity,
    storageMode,
    shrinkPolicy,
    1,
  )
}

/**
 * Shared educational dynamic-array capacity simulator supporting geometric 2x growth
 * and optional quarter-full shrinking (C > 1 and 4n <= C -> max(1, n, floor(C/2))).
 */
export function simulateDynamicCapacityOperations(
  operations: readonly ("append" | "delete-last")[],
  options?: {
    initialLength?: number
    initialCapacity?: number
    shrinkPolicy?: ShrinkPolicy
    maxCapacity?: number
  },
): CapacitySimulationSummary {
  const maxCap = options?.maxCapacity ?? ARRAY_STORAGE_LIMITS.maxCapacity
  const shrinkPolicy: ShrinkPolicy = options?.shrinkPolicy ?? "quarter-full"
  const initCap = Math.max(
    0,
    Math.min(maxCap, Math.trunc(options?.initialCapacity ?? 0)),
  )
  let length = Math.max(
    0,
    Math.min(initCap, Math.trunc(options?.initialLength ?? 0)),
  )
  let capacity = initCap
  let allocations = 0
  let expansions = 0
  let shrinks = 0
  let totalRelocationCopies = 0
  let totalElementWrites = 0
  let totalSlotClears = 0
  const steps: CapacityPolicyStep[] = []

  for (let idx = 0; idx < operations.length; idx++) {
    const op = operations[idx]!
    const oldLength = length
    const oldCapacity = capacity
    let resized = false
    let resizeDirection: "none" | "expand" | "shrink" = "none"
    let relocationCopies = 0
    let elementWrites = 0
    let slotClears = 0

    if (op === "append") {
      if (length >= capacity) {
        const exp = computeGeometricExpansionCapacity(
          capacity,
          length + 1,
          maxCap,
        )
        if (!exp.ok) {
          continue
        }
        capacity = exp.newCapacity
        allocations += 1
        expansions += 1
        resized = true
        resizeDirection = "expand"
        relocationCopies = oldLength
        totalRelocationCopies += relocationCopies
        elementWrites += relocationCopies
      }
      length += 1
      elementWrites += 1
      totalElementWrites += elementWrites
    } else if (op === "delete-last") {
      if (length === 0) {
        continue
      }
      length -= 1
      slotClears = 1
      totalSlotClears += 1
      const shrinkDecision = computeQuarterFullShrinkCapacity(
        length,
        capacity,
        "dynamic",
        shrinkPolicy,
        1,
      )
      if (shrinkDecision.shouldShrink) {
        capacity = shrinkDecision.newCapacity
        allocations += 1
        shrinks += 1
        resized = true
        resizeDirection = "shrink"
        relocationCopies = length
        totalRelocationCopies += relocationCopies
        elementWrites += relocationCopies
        totalElementWrites += elementWrites
      }
    }

    steps.push({
      operationIndex: idx + 1,
      kind: op,
      oldLength,
      newLength: length,
      oldCapacity,
      newCapacity: capacity,
      resized,
      resizeDirection,
      relocationCopies,
      elementWrites,
      slotClears,
    })
  }

  return {
    initialCapacity: initCap,
    finalLength: length,
    finalCapacity: capacity,
    allocations,
    expansions,
    shrinks,
    totalRelocationCopies,
    totalElementWrites,
    totalSlotClears,
    steps,
  }
}
