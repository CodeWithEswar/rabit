import { z } from "zod"
import type { FibonacciSearchMode } from "../../../structures/search/fibonacci-search-state"
import {
  BINARY_SEARCH_INPUT_LIMITS,
  findFirstUnsortedViolation,
} from "../binary-search/schema"
import { FIBONACCI_SEARCH_CLASSIC_TARGET } from "./presets"

export const FIBONACCI_SEARCH_INPUT_LIMITS = {
  ...BINARY_SEARCH_INPUT_LIMITS,
  defaultTarget: FIBONACCI_SEARCH_CLASSIC_TARGET,
} as const

export const FIBONACCI_SEARCH_MODES: readonly {
  id: FibonacciSearchMode
  label: string
  description: string
}[] = [
  {
    id: "any-match",
    label: "Any match",
    description:
      "Stops immediately when a probe or final candidate equals target and returns its index.",
  },
  {
    id: "first-occurrence",
    label: "First occurrence",
    description:
      "Records a matching index and reduces leftward (F(m-2), F(m-1)-F(m-2), ...) to locate the earliest duplicate.",
  },
] as const

export function normalizeFibonacciSearchMode(
  raw?: string | null,
): FibonacciSearchMode {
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
      FIBONACCI_SEARCH_INPUT_LIMITS.minValue,
      `${label} must be >= ${FIBONACCI_SEARCH_INPUT_LIMITS.minValue}.`,
    )
    .max(
      FIBONACCI_SEARCH_INPUT_LIMITS.maxValue,
      `${label} must be <= ${FIBONACCI_SEARCH_INPUT_LIMITS.maxValue}.`,
    )

export const fibonacciSearchInputSchema = z
  .object({
    values: z
      .array(safeBoundedIntSchema("Element"))
      .min(FIBONACCI_SEARCH_INPUT_LIMITS.minArrayLength)
      .max(
        FIBONACCI_SEARCH_INPUT_LIMITS.maxArrayLength,
        `Input array length cannot exceed ${FIBONACCI_SEARCH_INPUT_LIMITS.maxArrayLength}.`,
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

export type FibonacciSearchInput = z.infer<typeof fibonacciSearchInputSchema>
