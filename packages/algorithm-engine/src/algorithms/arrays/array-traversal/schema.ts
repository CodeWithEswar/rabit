import { z } from "zod"
import type {
  TraversalDirection,
  TraversalOperation,
} from "../../../structures/arrays/array-traversal-state"

export const ARRAY_TRAVERSAL_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999_999,
  maxValue: 999_999,
  minStride: 1,
  maxStride: 128,
  defaultTarget: 4,
} as const

export const TRAVERSAL_DIRECTIONS: readonly {
  id: TraversalDirection
  label: string
  description: string
}[] = [
  {
    id: "forward",
    label: "Forward",
    description: "Traverse from index 0 ascending by positive stride s toward n - 1.",
  },
  {
    id: "reverse",
    label: "Reverse",
    description: "Traverse from index n - 1 descending by positive stride s toward 0 without mutating array order.",
  },
] as const

export const TRAVERSAL_OPERATIONS: readonly {
  id: TraversalOperation
  label: string
  description: string
}[] = [
  {
    id: "sum",
    label: "Sum elements",
    description: "Maintain a scalar running total sum += A[i] (returns 0 on empty traversal).",
  },
  {
    id: "visit",
    label: "Visit only",
    description: "Inspect each scheduled index sequentially without performing aggregation or comparison.",
  },
  {
    id: "count",
    label: "Count visited",
    description: "Count scheduled elements visited by the pointer (ceil(n / stride) when n > 0).",
  },
  {
    id: "min",
    label: "Minimum value",
    description: "Seed minimum from first visited element and track earliest encounter-order minimum index.",
  },
  {
    id: "max",
    label: "Maximum value",
    description: "Seed maximum from first visited element and track earliest encounter-order maximum index.",
  },
  {
    id: "average",
    label: "Average value",
    description: "Accumulate sum and count during scan, executing one floating-point division when count > 0.",
  },
  {
    id: "count-matching",
    label: "Count matching value",
    description: "Compare every scheduled element against target without early exit (unlike Linear Search).",
  },
] as const

export function normalizeTraversalDirection(
  raw?: string,
): TraversalDirection {
  return raw === "reverse" ? "reverse" : "forward"
}

export function normalizeTraversalOperation(
  raw?: string,
): TraversalOperation {
  switch (raw) {
    case "visit":
    case "sum":
    case "count":
    case "min":
    case "max":
    case "average":
    case "count-matching":
      return raw
    default:
      return "sum"
  }
}

export const arrayTraversalInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .finite("Elements must be finite numbers.")
        .int("Elements must be integers.")
        .min(ARRAY_TRAVERSAL_INPUT_LIMITS.minValue)
        .max(ARRAY_TRAVERSAL_INPUT_LIMITS.maxValue),
    )
    .min(ARRAY_TRAVERSAL_INPUT_LIMITS.minArrayLength)
    .max(ARRAY_TRAVERSAL_INPUT_LIMITS.maxArrayLength),
  direction: z.enum(["forward", "reverse"]).default("forward"),
  stride: z
    .number()
    .finite("Stride must be finite.")
    .int("Stride must be a positive integer.")
    .min(ARRAY_TRAVERSAL_INPUT_LIMITS.minStride, "Stride must be >= 1.")
    .max(ARRAY_TRAVERSAL_INPUT_LIMITS.maxStride, "Stride must be <= 128.")
    .default(1),
  operation: z
    .enum([
      "visit",
      "sum",
      "count",
      "min",
      "max",
      "average",
      "count-matching",
    ])
    .default("sum"),
  target: z
    .number()
    .finite("Target must be finite.")
    .int("Target must be an integer.")
    .min(ARRAY_TRAVERSAL_INPUT_LIMITS.minValue)
    .max(ARRAY_TRAVERSAL_INPUT_LIMITS.maxValue)
    .optional(),
})

export type ArrayTraversalInput = z.infer<typeof arrayTraversalInputSchema>
