import type { ArrayItemState } from "../../core/contracts"

export type ArrayStorageMode = "fixed" | "dynamic"

export type ShrinkPolicy = "disabled" | "quarter-full"

export const SHRINK_POLICIES: readonly {
  id: ShrinkPolicy
  label: string
  description: string
}[] = [
  {
    id: "disabled",
    label: "Shrink disabled",
    description:
      "Allocated capacity stays constant after deletion; only logical length decreases and trailing slots clear.",
  },
  {
    id: "quarter-full",
    label: "Quarter-full shrinking (4n ≤ C)",
    description:
      "When occupancy falls to 25% or less (C > 1 and 4 * n <= C), shrinks once to max(1, n, floor(C / 2)).",
  },
] as const

export type ArraySlot =
  | { kind: "empty" }
  | { kind: "occupied"; element: ArrayItemState }

export interface RelocationState {
  oldCapacity: number
  newCapacity: number
  growthFactor: number
  reason?: "expand" | "shrink"
  oldSlots: ArraySlot[]
  newSlots: ArraySlot[]
  copiedCount: number
  totalToCopy: number
  activeSourceIndex: number | null
  activeDestIndex: number | null
  copiedIndices: number[]
  committed: boolean
}

export const ARRAY_STORAGE_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  maxCapacity: 256,
  minValue: -999_999,
  maxValue: 999_999,
} as const

export const STORAGE_MODES: readonly {
  id: ArrayStorageMode
  label: string
  description: string
}[] = [
  {
    id: "fixed",
    label: "Fixed capacity",
    description:
      "Capacity remains constant; insertion fails safely if logical length equals capacity.",
  },
  {
    id: "dynamic",
    label: "Dynamic capacity",
    description:
      "Automatically allocates geometric 2x capacity when full (up to configured maximum).",
  },
] as const

export function createEmptySlots(capacity: number): ArraySlot[] {
  const safeCap = Math.max(0, Math.trunc(capacity))
  return Array.from({ length: safeCap }, () => ({ kind: "empty" as const }))
}

export function createOccupiedStorage(
  values: readonly number[],
  capacity: number,
  idPrefix = "el",
): ArraySlot[] {
  const slots = createEmptySlots(capacity)
  const limit = Math.min(values.length, slots.length)
  for (let i = 0; i < limit; i++) {
    slots[i] = {
      kind: "occupied",
      element: {
        id: `${idPrefix}-${i}`,
        value: values[i]!,
        initialIndex: i,
      },
    }
  }
  return slots
}

export function cloneArraySlot(slot: ArraySlot): ArraySlot {
  if (slot.kind === "empty") return { kind: "empty" }
  return { kind: "occupied", element: { ...slot.element } }
}

export function cloneArraySlots(slots: readonly ArraySlot[]): ArraySlot[] {
  return slots.map(cloneArraySlot)
}

export function slotsToLogicalArray(
  slots: readonly ArraySlot[],
  logicalLength: number,
): number[] {
  const out: number[] = []
  const limit = Math.min(logicalLength, slots.length)
  for (let i = 0; i < limit; i++) {
    const slot = slots[i]
    if (slot && slot.kind === "occupied") {
      out.push(slot.element.value)
    }
  }
  return out
}

export function slotsToItems(
  slots: readonly ArraySlot[],
  logicalLength: number,
): ArrayItemState[] {
  const out: ArrayItemState[] = []
  const limit = Math.min(logicalLength, slots.length)
  for (let i = 0; i < limit; i++) {
    const slot = slots[i]
    if (slot && slot.kind === "occupied") {
      out.push({ ...slot.element })
    }
  }
  return out
}

export function slotsToNullableItems(
  slots: readonly ArraySlot[],
): (ArrayItemState | null)[] {
  return slots.map((slot) =>
    slot.kind === "occupied" ? { ...slot.element } : null,
  )
}

export function findDuplicateIdentityIndices(
  slots: readonly ArraySlot[],
): number[] {
  const byId = new Map<string, number[]>()
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i]
    if (slot?.kind === "occupied") {
      const list = byId.get(slot.element.id) ?? []
      list.push(i)
      byId.set(slot.element.id, list)
    }
  }
  const duplicateIndices: number[] = []
  for (const indices of byId.values()) {
    if (indices.length > 1) {
      duplicateIndices.push(...indices)
    }
  }
  return duplicateIndices.sort((a, b) => a - b)
}

export type CapacityExpansionDecision =
  | { ok: true; newCapacity: number; growthFactor: number }
  | { ok: false; reason: string; maxCapacity: number }

export function computeGeometricExpansionCapacity(
  oldCapacity: number,
  requiredLength: number,
  maxCapacity: number = ARRAY_STORAGE_LIMITS.maxCapacity,
): CapacityExpansionDecision {
  const safeOld = Math.max(0, Math.trunc(oldCapacity))
  const newCapacity = Math.min(maxCapacity, Math.max(1, 2 * safeOld))
  if (newCapacity < requiredLength) {
    return {
      ok: false,
      maxCapacity,
      reason: `Cannot expand beyond maximum supported capacity (${maxCapacity}): need ${requiredLength} slots.`,
    }
  }
  return {
    ok: true,
    newCapacity,
    growthFactor: safeOld === 0 ? 1 : 2,
  }
}

export interface CapacityShrinkDecision {
  shouldShrink: boolean
  oldCapacity: number
  newCapacity: number
  shrinkFactor: number
  occupancyRatio: number
  status: "not-applicable" | "disabled" | "above-threshold" | "shrunk"
  reason: string
}

/**
 * Evaluates optional quarter-full shrinking policy:
 * Minimum capacity = 1. If C > 1 and 4 * n <= C, shrink once to max(1, n, floor(C / 2)).
 */
export function computeQuarterFullShrinkCapacity(
  logicalLength: number,
  currentCapacity: number,
  storageMode: ArrayStorageMode,
  shrinkPolicy: ShrinkPolicy,
  minCapacity = 1,
): CapacityShrinkDecision {
  const n = Math.max(0, Math.trunc(logicalLength))
  const cap = Math.max(0, Math.trunc(currentCapacity))
  const occupancyRatio = cap === 0 ? 1 : n / cap

  if (storageMode !== "dynamic") {
    return {
      shouldShrink: false,
      oldCapacity: cap,
      newCapacity: cap,
      shrinkFactor: 1,
      occupancyRatio,
      status: "not-applicable",
      reason: "Fixed-capacity storage never automatically shrinks allocated capacity.",
    }
  }

  if (shrinkPolicy === "disabled") {
    return {
      shouldShrink: false,
      oldCapacity: cap,
      newCapacity: cap,
      shrinkFactor: 1,
      occupancyRatio,
      status: "disabled",
      reason: "Capacity shrinking is disabled; retaining existing allocated capacity.",
    }
  }

  if (cap <= minCapacity) {
    return {
      shouldShrink: false,
      oldCapacity: cap,
      newCapacity: cap,
      shrinkFactor: 1,
      occupancyRatio,
      status: "above-threshold",
      reason: `Capacity (${cap}) is already at or below minimum shrink capacity (${minCapacity}).`,
    }
  }

  if (4 * n > cap) {
    return {
      shouldShrink: false,
      oldCapacity: cap,
      newCapacity: cap,
      shrinkFactor: 1,
      occupancyRatio,
      status: "above-threshold",
      reason: `Occupancy ${n}/${cap} (${Math.round(occupancyRatio * 100)}%) is above quarter-full threshold (4n > C).`,
    }
  }

  const nextCap = Math.max(minCapacity, n, Math.floor(cap / 2))
  if (nextCap >= cap) {
    return {
      shouldShrink: false,
      oldCapacity: cap,
      newCapacity: cap,
      shrinkFactor: 1,
      occupancyRatio,
      status: "above-threshold",
      reason: `Computed capacity (${nextCap}) does not reduce current capacity (${cap}).`,
    }
  }

  return {
    shouldShrink: true,
    oldCapacity: cap,
    newCapacity: nextCap,
    shrinkFactor: nextCap / cap,
    occupancyRatio,
    status: "shrunk",
    reason: `4 × ${n} ≤ ${cap} (occupancy ${Math.round(occupancyRatio * 100)}%): shrink capacity from ${cap} to ${nextCap}.`,
  }
}
