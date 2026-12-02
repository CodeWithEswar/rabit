import { z } from "zod"
import type { LinearSearchMode } from "./search-modes"

export const LINEAR_SEARCH_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999999,
  maxValue: 999999,
  defaultTarget: 23,
} as const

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
      LINEAR_SEARCH_INPUT_LIMITS.minValue,
      `${label} must be >= ${LINEAR_SEARCH_INPUT_LIMITS.minValue}.`,
    )
    .max(
      LINEAR_SEARCH_INPUT_LIMITS.maxValue,
      `${label} must be <= ${LINEAR_SEARCH_INPUT_LIMITS.maxValue}.`,
    )

export const linearSearchModeSchema = z.enum(["first", "last", "all"])

export const linearSearchInputSchema = z.object({
  values: z
    .array(safeBoundedIntSchema("Element"))
    .min(
      LINEAR_SEARCH_INPUT_LIMITS.minArrayLength,
      `Array must contain at least ${LINEAR_SEARCH_INPUT_LIMITS.minArrayLength} elements.`,
    )
    .max(
      LINEAR_SEARCH_INPUT_LIMITS.maxArrayLength,
      `Array must contain at most ${LINEAR_SEARCH_INPUT_LIMITS.maxArrayLength} elements.`,
    ),
  target: safeBoundedIntSchema("Target")
    .optional()
    .default(LINEAR_SEARCH_INPUT_LIMITS.defaultTarget),
  mode: linearSearchModeSchema.optional().default("first"),
})

export interface LinearSearchInput {
  values: number[]
  target?: number
  mode?: LinearSearchMode
}

export function validateLinearSearchTarget(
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
  if (!Number.isFinite(value) || Number.isNaN(value) || !Number.isSafeInteger(value)) {
    return { ok: false, error: "Target must be a safe finite integer." }
  }
  if (
    value < LINEAR_SEARCH_INPUT_LIMITS.minValue ||
    value > LINEAR_SEARCH_INPUT_LIMITS.maxValue
  ) {
    return {
      ok: false,
      error: `Target must stay within [${LINEAR_SEARCH_INPUT_LIMITS.minValue}, ${LINEAR_SEARCH_INPUT_LIMITS.maxValue}].`,
    }
  }
  return { ok: true, value: Object.is(value, -0) ? 0 : value }
}
