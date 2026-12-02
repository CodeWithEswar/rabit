import { z } from "zod"
import type { InterpolationSearchMode } from "../../../structures/search/interpolation-search-state"
import {
  BINARY_SEARCH_INPUT_LIMITS,
  findFirstUnsortedViolation,
} from "../binary-search/schema"
import { INTERPOLATION_SEARCH_CLASSIC_TARGET } from "./presets"

export const INTERPOLATION_SEARCH_INPUT_LIMITS = {
  ...BINARY_SEARCH_INPUT_LIMITS,
  defaultTarget: INTERPOLATION_SEARCH_CLASSIC_TARGET,
} as const

export const INTERPOLATION_SEARCH_MODES: readonly {
  id: InterpolationSearchMode
  label: string
  description: string
}[] = [
  {
    id: "any-match",
    label: "Any match",
    description:
      "Stops immediately when a[position] === target and returns that matching index.",
  },
  {
    id: "first-occurrence",
    label: "First occurrence",
    description:
      "Records any match as a candidate and shrinks high = position - 1 to locate the smallest matching index.",
  },
] as const

export function normalizeInterpolationSearchMode(
  raw?: string | null,
): InterpolationSearchMode {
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
      INTERPOLATION_SEARCH_INPUT_LIMITS.minValue,
      `${label} must be >= ${INTERPOLATION_SEARCH_INPUT_LIMITS.minValue}.`,
    )
    .max(
      INTERPOLATION_SEARCH_INPUT_LIMITS.maxValue,
      `${label} must be <= ${INTERPOLATION_SEARCH_INPUT_LIMITS.maxValue}.`,
    )

export const interpolationSearchInputSchema = z
  .object({
    values: z
      .array(safeBoundedIntSchema("Element"))
      .min(INTERPOLATION_SEARCH_INPUT_LIMITS.minArrayLength)
      .max(
        INTERPOLATION_SEARCH_INPUT_LIMITS.maxArrayLength,
        `Input array length cannot exceed ${INTERPOLATION_SEARCH_INPUT_LIMITS.maxArrayLength}.`,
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

export type InterpolationSearchInput = z.infer<
  typeof interpolationSearchInputSchema
>
