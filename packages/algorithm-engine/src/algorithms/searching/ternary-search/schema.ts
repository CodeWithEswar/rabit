import { z } from "zod"
import type { TernarySearchMode } from "../../../structures/search/ternary-search-state"
import {
  BINARY_SEARCH_INPUT_LIMITS,
  findFirstUnsortedViolation,
} from "../binary-search/schema"
import { TERNARY_SEARCH_CLASSIC_TARGET } from "./presets"

export const TERNARY_SEARCH_INPUT_LIMITS = {
  ...BINARY_SEARCH_INPUT_LIMITS,
  defaultTarget: TERNARY_SEARCH_CLASSIC_TARGET,
} as const

export const TERNARY_SEARCH_MODES: ReadonlyArray<{
  id: TernarySearchMode
  label: string
  description: string
}> = [
  {
    id: "any-match",
    label: "Any match",
    description:
      "Return immediately as soon as either midpoint equals target (up to 4 comparisons per nonmatching iteration).",
  },
  {
    id: "first-occurrence",
    label: "First occurrence",
    description:
      "Record a matching midpoint as provisional and continue narrowing indices strictly before it without linear scanning.",
  },
] as const

export function normalizeTernarySearchMode(
  raw?: string | null,
): TernarySearchMode {
  return raw === "first-occurrence" ? "first-occurrence" : "any-match"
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
      TERNARY_SEARCH_INPUT_LIMITS.minValue,
      `${label} must be >= ${TERNARY_SEARCH_INPUT_LIMITS.minValue}.`,
    )
    .max(
      TERNARY_SEARCH_INPUT_LIMITS.maxValue,
      `${label} must be <= ${TERNARY_SEARCH_INPUT_LIMITS.maxValue}.`,
    )

export const ternarySearchInputSchema = z
  .object({
    values: z
      .array(safeBoundedIntSchema("Element"))
      .min(TERNARY_SEARCH_INPUT_LIMITS.minArrayLength)
      .max(
        TERNARY_SEARCH_INPUT_LIMITS.maxArrayLength,
        `Input array length cannot exceed ${TERNARY_SEARCH_INPUT_LIMITS.maxArrayLength}.`,
      ),
    target: safeBoundedIntSchema("Target"),
    mode: z.enum(["any-match", "first-occurrence"]).default("any-match"),
  })
  .superRefine((data, ctx) => {
    const violation = findFirstUnsortedViolation(data.values)
    if (violation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["values"],
        message: `Input must be sorted in non-decreasing order. Violation at index ${violation.index}: ${violation.previousValue} > ${violation.value}.`,
      })
    }
  })

export type TernarySearchInput = z.infer<typeof ternarySearchInputSchema>
