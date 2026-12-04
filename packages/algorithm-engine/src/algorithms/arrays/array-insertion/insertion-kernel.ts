import type { ArrayStorageMode } from "../../../structures/arrays/array-storage"
import { evaluateCapacityForInsertion } from "./capacity-policy"

export interface ShiftComparisonStep {
  stepNumber: number
  direction: "right-to-left" | "left-to-right"
  operation: string
  slots: (number | null)[]
  note: string
}

export interface IncorrectShiftDemoResult {
  original: (number | null)[]
  insertionIndex: number
  insertionValue: number
  correctSteps: ShiftComparisonStep[]
  incorrectSteps: ShiftComparisonStep[]
  correctFinal: (number | null)[]
  incorrectFinal: (number | null)[]
  overwrittenValues: number[]
}

/**
 * Isolated educational comparison showing why right-to-left copying preserves
 * elements while left-to-right copying overwrites values prematurely.
 * Never used inside the production insertion kernel.
 */
export function incorrectLeftToRightShiftDemo(
  values: readonly number[],
  insertionIndex: number,
  insertionValue: number,
): IncorrectShiftDemoResult {
  const n = values.length
  const safeP = Math.max(0, Math.min(n, Math.trunc(insertionIndex)))
  const baseSlots: (number | null)[] = [...values, null]

  // 1. Correct right-to-left copy loop
  const correctSlots = [...baseSlots]
  const correctSteps: ShiftComparisonStep[] = []
  let cStep = 1
  for (let i = n; i > safeP; i--) {
    correctSlots[i] = correctSlots[i - 1]!
    correctSteps.push({
      stepNumber: cStep++,
      direction: "right-to-left",
      operation: `A[${i}] = A[${i - 1}]`,
      slots: [...correctSlots],
      note: `Copied ${correctSlots[i]} rightward into unused slot [${i}].`,
    })
  }
  correctSlots[safeP] = insertionValue
  correctSteps.push({
    stepNumber: cStep,
    direction: "right-to-left",
    operation: `A[${safeP}] = ${insertionValue}`,
    slots: [...correctSlots],
    note: `All suffix values preserved; wrote ${insertionValue} at [${safeP}].`,
  })

  // 2. Buggy left-to-right loop (educational counterexample)
  const buggySlots = [...baseSlots]
  const incorrectSteps: ShiftComparisonStep[] = []
  const overwrittenValues: number[] = []
  let bStep = 1
  for (let i = safeP + 1; i <= n; i++) {
    const destBefore = buggySlots[i]
    const srcVal = buggySlots[i - 1]
    if (destBefore !== null && srcVal !== destBefore) {
      overwrittenValues.push(destBefore!)
    }
    buggySlots[i] = srcVal!
    incorrectSteps.push({
      stepNumber: bStep++,
      direction: "left-to-right",
      operation: `A[${i}] = A[${i - 1}]`,
      slots: [...buggySlots],
      note:
        destBefore !== null
          ? `Overwrote uncopied ${destBefore} at [${i}] with ${srcVal}!`
          : `Copied ${srcVal} into [${i}].`,
    })
  }
  buggySlots[safeP] = insertionValue
  incorrectSteps.push({
    stepNumber: bStep,
    direction: "left-to-right",
    operation: `A[${safeP}] = ${insertionValue}`,
    slots: [...buggySlots],
    note: `Inserted ${insertionValue}, but original suffix was corrupted.`,
  })

  return {
    original: baseSlots,
    insertionIndex: safeP,
    insertionValue,
    correctSteps,
    incorrectSteps,
    correctFinal: correctSlots,
    incorrectFinal: buggySlots,
    overwrittenValues,
  }
}

export function referenceInsertionOracle(
  values: readonly number[],
  capacity: number,
  insertionIndex: number,
  insertionValue: number,
  storageMode: ArrayStorageMode,
): {
  status: "inserted" | "capacity-exceeded"
  values: number[]
  capacity: number
} {
  const decision = evaluateCapacityForInsertion(
    values.length,
    capacity,
    storageMode,
  )
  if (!decision.canInsert) {
    return {
      status: "capacity-exceeded",
      values: [...values],
      capacity,
    }
  }
  const out = [...values]
  out.splice(insertionIndex, 0, insertionValue)
  return {
    status: "inserted",
    values: out,
    capacity: decision.targetCapacity,
  }
}
