import { z } from "zod"
import type { ExponentialSearchMode } from "../../../structures/search/exponential-search-state"
import {
  BINARY_SEARCH_INPUT_LIMITS,
  findFirstUnsortedViolation,
} from "../binary-search/schema"
import { EXPONENTIAL_SEARCH_CLASSIC_TARGET } from "./presets"

export const EXPONENTIAL_SEARCH_INPUT_LIMITS = {
  ...BINARY_SEARCH_INPUT_LIMITS,
  defaultTarget: EXPONENTIAL_SEARCH_CLASSIC_TARGET,
} as const

export const EXPONENTIAL_SEARCH_MODES: readonly {
  id: ExponentialSearchMode
  label: string
  description: string
}[] = [
  {
    id: "any-match",
    label: "Any match",
    description:
      "Stops bounded Binary Search as soon as a[mid] === target and returns that matching index.",
  },
  {
    id: "first-occurrence",
    label: "First occurrence",
    description:
      "Continues bounded Binary Search toward the left half after finding a match so the smallest matching index is returned.",
  },
] as const

export function normalizeExponentialSearchMode(
  raw?: string | null,
): ExponentialSearchMode {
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
      EXPONENTIAL_SEARCH_INPUT_LIMITS.minValue,
      `${label} must be >= ${EXPONENTIAL_SEARCH_INPUT_LIMITS.minValue}.`,
    )
    .max(
      EXPONENTIAL_SEARCH_INPUT_LIMITS.maxValue,
      `${label} must be <= ${EXPONENTIAL_SEARCH_INPUT_LIMITS.maxValue}.`,
    )

export const exponentialSearchInputSchema = z
  .object({
    values: z
      .array(safeBoundedIntSchema("Element"))
      .min(EXPONENTIAL_SEARCH_INPUT_LIMITS.minArrayLength)
      .max(
        EXPONENTIAL_SEARCH_INPUT_LIMITS.maxArrayLength,
        `Input array length cannot exceed ${EXPONENTIAL_SEARCH_INPUT_LIMITS.maxArrayLength}.`,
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

export type ExponentialSearchInput = z.infer<
  typeof exponentialSearchInputSchema
>
