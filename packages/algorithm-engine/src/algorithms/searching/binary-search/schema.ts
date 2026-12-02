import { z } from "zod"
import {
  isSupportedBinarySearchCombination,
  type BinarySearchImplementation,
  type BinarySearchMode,
} from "./search-modes"

export const BINARY_SEARCH_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999_999,
  maxValue: 999_999,
  defaultTarget: 37,
} as const

export interface UnsortedViolation {
  previousIndex: number
  previousValue: number
  index: number
  value: number
}

export function findFirstUnsortedViolation(
  array: readonly number[],
): UnsortedViolation | null {
  for (let i = 1; i < array.length; i++) {
    if (array[i - 1]! > array[i]!) {
      return {
        previousIndex: i - 1,
        previousValue: array[i - 1]!,
        index: i,
        value: array[i]!,
      }
    }
  }
  return null
}

export function isSortedNondecreasing(array: readonly number[]): boolean {
  return findFirstUnsortedViolation(array) === null
}

export function sortValuesAscending(array: readonly number[]): number[] {
  return [...array].sort((a, b) => a - b)
}

const safeBoundedIntSchema = (label: string) =>
  z
    .number()
    .refine(
      (val) => Number.isFinite(val) && !Number.isNaN(val),
      `${label} must be a finite number.`,
    )
    .refine(
      (val) => Number.isSafeInteger(val),
      `${label} must be a safe integer.`,
    )
    .min(
      BINARY_SEARCH_INPUT_LIMITS.minValue,
      `${label} must be >= ${BINARY_SEARCH_INPUT_LIMITS.minValue}.`,
    )
    .max(
      BINARY_SEARCH_INPUT_LIMITS.maxValue,
      `${label} must be <= ${BINARY_SEARCH_INPUT_LIMITS.maxValue}.`,
    )

export const binarySearchModeSchema = z.enum([
  "standard",
  "first",
  "last",
  "all",
  "lower-bound",
  "upper-bound",
])

export const binarySearchImplementationSchema = z.enum([
  "iterative",
  "recursive",
])

export const binarySearchInputSchema = z
  .object({
    values: z
      .array(safeBoundedIntSchema("Element"))
      .min(
        BINARY_SEARCH_INPUT_LIMITS.minArrayLength,
        `Array must contain at least ${BINARY_SEARCH_INPUT_LIMITS.minArrayLength} elements.`,
      )
      .max(
        BINARY_SEARCH_INPUT_LIMITS.maxArrayLength,
        `Array must contain at most ${BINARY_SEARCH_INPUT_LIMITS.maxArrayLength} elements.`,
      ),
    target: safeBoundedIntSchema("Target")
      .optional()
      .default(BINARY_SEARCH_INPUT_LIMITS.defaultTarget),
    mode: binarySearchModeSchema.optional().default("standard"),
    implementation: binarySearchImplementationSchema
      .optional()
      .default("iterative"),
  })
  .superRefine((data, ctx) => {
    const violation = findFirstUnsortedViolation(data.values)
    if (violation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["values"],
        message: `Binary Search requires non-decreasing sorted input: index ${violation.previousIndex} (${violation.previousValue}) > index ${violation.index} (${violation.value}).`,
      })
    }
    if (!isSupportedBinarySearchCombination(data.mode, data.implementation)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["implementation"],
        message: `Recursive implementation currently supports Standard Binary Search only (selected mode: "${data.mode}"). Switch to Iterative for boundary/occurrence searches.`,
      })
    }
  })

export interface BinarySearchInput {
  values: number[]
  target?: number
  mode?: BinarySearchMode
  implementation?: BinarySearchImplementation
}

export function validateBinarySearchTarget(
  rawText: string,
): { ok: true; value: number } | { ok: false; error: string } {
  const trimmed = rawText.trim()
  if (!trimmed) {
    return { ok: false, error: "Enter an integer target value." }
  }
  if (!/^[+-]?\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: `Invalid target "${trimmed}": only signed integers are accepted.`,
    }
  }
  const value = Number(trimmed)
  if (
    !Number.isSafeInteger(value) ||
    value < BINARY_SEARCH_INPUT_LIMITS.minValue ||
    value > BINARY_SEARCH_INPUT_LIMITS.maxValue
  ) {
    return {
      ok: false,
      error: `Target must be an integer within [${BINARY_SEARCH_INPUT_LIMITS.minValue}, ${BINARY_SEARCH_INPUT_LIMITS.maxValue}].`,
    }
  }
  return { ok: true, value }
}
