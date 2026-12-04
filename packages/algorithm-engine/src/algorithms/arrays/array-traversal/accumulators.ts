import type {
  TraversalDirection,
  TraversalOperation,
  TraversalResult,
} from "../../../structures/arrays/array-traversal-state"
import { computeTraversalSchedule } from "./traversal-schedule"

export const SIMULATED_ELEMENT_SIZES = [1, 2, 4, 8] as const
export type SimulatedElementSize = (typeof SIMULATED_ELEMENT_SIZES)[number]

/**
 * Educational simulated memory address calculation:
 * Address(A[i]) = BaseAddress + i * ElementSize.
 * Explicitly distinct from JavaScript engine heap object representation.
 */
export function computeSimulatedAddress(params: {
  baseAddress: number
  index: number
  elementSize: number
}): { decimal: number; hex: string } {
  const decimal = params.baseAddress + params.index * params.elementSize
  const hex = `0x${Math.max(0, decimal).toString(16).toUpperCase()}`
  return { decimal, hex }
}

/**
 * Independent reference computation used to cross-check generator traces.
 */
export function computeReferenceTraversalResult(
  values: readonly number[],
  direction: TraversalDirection,
  stride: number,
  operation: TraversalOperation,
  target = 0,
): TraversalResult {
  const schedule = computeTraversalSchedule(values.length, direction, stride)
  const visitedIndices = [...schedule.scheduledIndices]
  const visitedValues = visitedIndices.map((idx) => values[idx]!)

  switch (operation) {
    case "visit":
      return {
        operation: "visit",
        visitedCount: visitedValues.length,
        visitedIndices,
        visitedValues,
      }
    case "sum":
      return {
        operation: "sum",
        sum: visitedValues.reduce((acc, v) => acc + v, 0),
        visitedCount: visitedValues.length,
        visitedIndices,
        visitedValues,
      }
    case "count":
      return {
        operation: "count",
        count: visitedValues.length,
        visitedIndices,
        visitedValues,
      }
    case "min": {
      if (visitedValues.length === 0) {
        return {
          operation: "min",
          minimum: null,
          minIndex: null,
          visitedCount: 0,
          visitedIndices,
          visitedValues,
        }
      }
      let minimum = visitedValues[0]!
      let minIndex = visitedIndices[0]!
      for (let j = 1; j < visitedValues.length; j++) {
        if (visitedValues[j]! < minimum) {
          minimum = visitedValues[j]!
          minIndex = visitedIndices[j]!
        }
      }
      return {
        operation: "min",
        minimum,
        minIndex,
        visitedCount: visitedValues.length,
        visitedIndices,
        visitedValues,
      }
    }
    case "max": {
      if (visitedValues.length === 0) {
        return {
          operation: "max",
          maximum: null,
          maxIndex: null,
          visitedCount: 0,
          visitedIndices,
          visitedValues,
        }
      }
      let maximum = visitedValues[0]!
      let maxIndex = visitedIndices[0]!
      for (let j = 1; j < visitedValues.length; j++) {
        if (visitedValues[j]! > maximum) {
          maximum = visitedValues[j]!
          maxIndex = visitedIndices[j]!
        }
      }
      return {
        operation: "max",
        maximum,
        maxIndex,
        visitedCount: visitedValues.length,
        visitedIndices,
        visitedValues,
      }
    }
    case "average": {
      if (visitedValues.length === 0) {
        return {
          operation: "average",
          average: null,
          sum: 0,
          count: 0,
          visitedIndices,
          visitedValues,
        }
      }
      const sum = visitedValues.reduce((acc, v) => acc + v, 0)
      return {
        operation: "average",
        average: sum / visitedValues.length,
        sum,
        count: visitedValues.length,
        visitedIndices,
        visitedValues,
      }
    }
    case "count-matching": {
      const matchingIndices: number[] = []
      for (let j = 0; j < visitedValues.length; j++) {
        if (visitedValues[j] === target) {
          matchingIndices.push(visitedIndices[j]!)
        }
      }
      return {
        operation: "count-matching",
        target,
        matchCount: matchingIndices.length,
        matchingIndices,
        visitedCount: visitedValues.length,
        visitedIndices,
        visitedValues,
      }
    }
  }
}
