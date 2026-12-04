import {
  ARRAY_STORAGE_LIMITS,
  computeGeometricExpansionCapacity,
  type ArrayStorageMode,
} from "../../../structures/arrays/array-storage"

export interface CapacityDecision {
  fitsDirectly: boolean
  needsExpansion: boolean
  canInsert: boolean
  oldCapacity: number
  targetCapacity: number
  growthFactor: number
  reason?: string
}

export function evaluateCapacityForInsertion(
  logicalLength: number,
  capacity: number,
  storageMode: ArrayStorageMode,
): CapacityDecision {
  if (logicalLength < capacity) {
    return {
      fitsDirectly: true,
      needsExpansion: false,
      canInsert: true,
      oldCapacity: capacity,
      targetCapacity: capacity,
      growthFactor: 1,
    }
  }

  if (storageMode === "fixed") {
    return {
      fitsDirectly: false,
      needsExpansion: false,
      canInsert: false,
      oldCapacity: capacity,
      targetCapacity: capacity,
      growthFactor: 1,
      reason: `Fixed-capacity array is full (logical length ${logicalLength} equals capacity ${capacity}).`,
    }
  }

  const expansion = computeGeometricExpansionCapacity(
    capacity,
    logicalLength + 1,
    ARRAY_STORAGE_LIMITS.maxCapacity,
  )
  if (!expansion.ok) {
    return {
      fitsDirectly: false,
      needsExpansion: true,
      canInsert: false,
      oldCapacity: capacity,
      targetCapacity: capacity,
      growthFactor: 1,
      reason: expansion.reason,
    }
  }

  return {
    fitsDirectly: false,
    needsExpansion: true,
    canInsert: true,
    oldCapacity: capacity,
    targetCapacity: expansion.newCapacity,
    growthFactor: expansion.growthFactor,
  }
}

export interface InsertionCostSummary {
  n: number
  p: number
  shifts: number
  readsWithoutExpansion: number
  writesWithoutExpansion: number
}

export function computeInsertionCost(n: number, p: number): InsertionCostSummary {
  const safeN = Math.max(0, Math.trunc(n))
  const safeP = Math.max(0, Math.min(safeN, Math.trunc(p)))
  const s = safeN - safeP
  return {
    n: safeN,
    p: safeP,
    shifts: s,
    readsWithoutExpansion: s,
    writesWithoutExpansion: s + 1,
  }
}

export interface DynamicAppendStep {
  appendIndex: number
  oldLength: number
  newLength: number
  oldCapacity: number
  newCapacity: number
  relocated: boolean
  relocationCopies: number
  elementWrites: number
}

export interface DynamicGrowthSimulation {
  appendsCount: number
  initialCapacity: number
  finalCapacity: number
  allocations: number
  totalRelocationCopies: number
  totalElementWrites: number
  averageWritesPerAppend: number
  steps: DynamicAppendStep[]
}

/**
 * Deterministic geometric-doubling append simulation starting at capacity 0,
 * excluding empty-slot initialization from element-write counts.
 */
export function simulateDynamicGrowthSequence(
  appendsCount: number,
  maxCapacity: number = ARRAY_STORAGE_LIMITS.maxCapacity,
): DynamicGrowthSimulation {
  const safeAppends = Math.max(0, Math.min(maxCapacity, Math.trunc(appendsCount)))
  let length = 0
  let capacity = 0
  let allocations = 0
  let totalRelocationCopies = 0
  let totalElementWrites = 0
  const steps: DynamicAppendStep[] = []

  for (let i = 1; i <= safeAppends; i++) {
    const oldLength = length
    const oldCapacity = capacity
    let relocated = false
    let relocationCopies = 0

    if (length >= capacity) {
      capacity = Math.min(maxCapacity, Math.max(1, 2 * capacity))
      allocations += 1
      relocated = true
      relocationCopies = oldLength
      totalRelocationCopies += relocationCopies
    }

    const elementWrites = relocationCopies + 1
    totalElementWrites += elementWrites
    length += 1

    steps.push({
      appendIndex: i,
      oldLength,
      newLength: length,
      oldCapacity,
      newCapacity: capacity,
      relocated,
      relocationCopies,
      elementWrites,
    })
  }

  return {
    appendsCount: safeAppends,
    initialCapacity: 0,
    finalCapacity: capacity,
    allocations,
    totalRelocationCopies,
    totalElementWrites,
    averageWritesPerAppend:
      safeAppends === 0 ? 0 : totalElementWrites / safeAppends,
    steps,
  }
}
