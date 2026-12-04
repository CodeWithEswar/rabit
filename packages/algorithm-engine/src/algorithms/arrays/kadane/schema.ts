import { z } from "zod"
import type {
  KadaneMode,
  KadaneVariant,
  SubarrayPolicy,
} from "../../../structures/arrays/kadane-state"

export const KADANE_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999_999,
  maxValue: 999_999,
  maxCubicTraceLength: 18,
  maxQuadraticTraceLength: 36,
} as const

export const KADANE_MODE_OPTIONS: readonly {
  id: KadaneMode
  label: string
  description: string
}[] = [
  {
    id: "maximum-subarray",
    label: "Maximum Subarray",
    description:
      "Find contiguous subarray maximizing sum via dp[i] = max(A[i], dp[i - 1] + A[i]).",
  },
  {
    id: "minimum-subarray",
    label: "Minimum Subarray",
    description:
      "Find contiguous subarray minimizing sum via dpMin[i] = min(A[i], dpMin[i - 1] + A[i]).",
  },
  {
    id: "maximum-circular-subarray",
    label: "Circular Maximum Subarray",
    description:
      "Fused single-pass linear max, linear min, and total sum comparing M vs T - m.",
  },
]

export const KADANE_VARIANT_OPTIONS: readonly {
  id: KadaneVariant
  label: string
  complexityTag: string
  description: string
}[] = [
  {
    id: "space-optimized",
    label: "Space-Optimized Kadane",
    complexityTag: "Θ(n) · Θ(1)",
    description: "Scalar state variables only (currentSum, currentStart, bestSum, bestStart, bestEnd).",
  },
  {
    id: "dp-table",
    label: "DP Table Kadane",
    complexityTag: "Θ(n) · Θ(n)",
    description: "Explicit dp[i] and starts[i] arrays revealed progressively as each index is computed.",
  },
  {
    id: "prefix-minimum",
    label: "Prefix-Minimum Alternative",
    complexityTag: "Θ(n) · Θ(1)",
    description: "Evaluates P[j] - min_{0 <= i < j} P[i] before inserting current prefix P[j].",
  },
  {
    id: "divide-and-conquer",
    label: "Divide & Conquer",
    complexityTag: "Θ(n log n) · Θ(log n)",
    description: "Recursive left, right, and crossing suffix + prefix comparison with Θ(log n) call stack.",
  },
  {
    id: "quadratic-brute-force",
    label: "Quadratic Enumeration",
    complexityTag: "Θ(n²) · Θ(1)",
    description: "Accumulates subarray sums incrementally across n(n+1)/2 candidates.",
  },
  {
    id: "cubic-brute-force",
    label: "Cubic Brute Force",
    complexityTag: "Θ(n³) · Θ(1)",
    description: "Educational three-loop baseline reading n(n+1)(n+2)/6 elements cleanly bounded.",
  },
]

export const KADANE_POLICY_OPTIONS: readonly {
  id: SubarrayPolicy
  label: string
  description: string
}[] = [
  {
    id: "nonempty",
    label: "Nonempty (length >= 1)",
    description: "Every valid result contains at least one element; returns null when array is empty.",
  },
  {
    id: "allow-empty",
    label: "Allow Empty (sum = 0)",
    description: "Permits empty subarray [0, 0) with sum 0 when no positive/negative improvement exists.",
  },
]

export function getAllowedVariantsForMode(mode: KadaneMode): KadaneVariant[] {
  if (mode === "maximum-circular-subarray") {
    return ["space-optimized"]
  }
  if (mode === "minimum-subarray") {
    return ["space-optimized", "dp-table"]
  }
  return [
    "space-optimized",
    "dp-table",
    "prefix-minimum",
    "divide-and-conquer",
    "quadratic-brute-force",
    "cubic-brute-force",
  ]
}

export function getAllowedPoliciesForMode(mode: KadaneMode): SubarrayPolicy[] {
  if (mode === "maximum-circular-subarray") {
    return ["nonempty"]
  }
  return ["nonempty", "allow-empty"]
}

export const kadaneInputSchema = z
  .object({
    mode: z
      .enum(["maximum-subarray", "minimum-subarray", "maximum-circular-subarray"])
      .default("maximum-subarray"),
    variant: z
      .enum([
        "space-optimized",
        "dp-table",
        "prefix-minimum",
        "divide-and-conquer",
        "quadratic-brute-force",
        "cubic-brute-force",
      ])
      .default("space-optimized"),
    subarrayPolicy: z.enum(["nonempty", "allow-empty"]).default("nonempty"),
    values: z
      .array(
        z
          .number({ message: "Every element must be a finite integer." })
          .int("Only integers are supported.")
          .min(KADANE_INPUT_LIMITS.minValue, "Element is below -999,999.")
          .max(KADANE_INPUT_LIMITS.maxValue, "Element exceeds 999,999."),
      )
      .min(KADANE_INPUT_LIMITS.minArrayLength)
      .max(
        KADANE_INPUT_LIMITS.maxArrayLength,
        `Array length cannot exceed ${KADANE_INPUT_LIMITS.maxArrayLength}.`,
      )
      .default([-2, 1, -3, 4, -1, 2, 1, -5, 4]),
  })
  .superRefine((data, ctx) => {
    const allowedVariants = getAllowedVariantsForMode(data.mode)
    if (!allowedVariants.includes(data.variant)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["variant"],
        message: `Implementation "${data.variant}" is not available in mode "${data.mode}".`,
      })
    }
    const allowedPolicies = getAllowedPoliciesForMode(data.mode)
    if (!allowedPolicies.includes(data.subarrayPolicy)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["subarrayPolicy"],
        message: `Circular mode requires nonempty subarray semantics.`,
      })
    }
    if (
      data.variant === "cubic-brute-force" &&
      data.values.length > KADANE_INPUT_LIMITS.maxCubicTraceLength
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["values"],
        message: `Cubic Θ(n³) trace comparison is capped at n <= ${KADANE_INPUT_LIMITS.maxCubicTraceLength} elements to protect browser memory.`,
      })
    }
    if (
      data.variant === "quadratic-brute-force" &&
      data.values.length > KADANE_INPUT_LIMITS.maxQuadraticTraceLength
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["values"],
        message: `Quadratic Θ(n²) trace comparison is capped at n <= ${KADANE_INPUT_LIMITS.maxQuadraticTraceLength} elements.`,
      })
    }
  })

export type KadaneInput = z.infer<typeof kadaneInputSchema>
