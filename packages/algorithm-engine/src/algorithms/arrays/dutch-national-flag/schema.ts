import { z } from "zod"
import type {
  DNFMode,
  DNFVariant,
} from "../../../structures/arrays/dnf-state"

export const DNF_INPUT_LIMITS = {
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999_999,
  maxValue: 999_999,
  minPivot: -999_999,
  maxPivot: 999_999,
} as const

export const DNF_MODE_OPTIONS: readonly {
  id: DNFMode
  label: string
  description: string
}[] = [
  {
    id: "sort-three-values",
    label: "Sort 0s, 1s & 2s",
    description:
      "Restricted Dutch National Flag sorting on {0, 1, 2} with fixed pivot = 1 in Θ(n) time and Θ(1) space.",
  },
  {
    id: "partition-around-pivot",
    label: "Generalized 3-Way Partition",
    description:
      "Partition arbitrary signed integers around any explicit signed pivot into < p, = p, and > p regions.",
  },
]

export const DNF_VARIANT_OPTIONS: readonly {
  id: DNFVariant
  label: string
  description: string
}[] = [
  {
    id: "canonical",
    label: "In-place 3-pointer DNF (Θ(1) aux)",
    description: "Canonical low/mid/high single-pass swaps skipping physical self-swaps.",
  },
  {
    id: "counting-overwrite",
    label: "Counting 2-pass overwrite (0/1/2)",
    description: "Counts frequencies of 0, 1, 2 in Θ(1) buckets and overwrites without preserving identity.",
  },
  {
    id: "stable-buckets",
    label: "Stable 3-bucket partition (Θ(n) aux)",
    description: "Separates element references into less/equal/greater buckets preserving relative ties.",
  },
]

export function getAllowedVariantsForDNFMode(mode: DNFMode): DNFVariant[] {
  if (mode === "sort-three-values") {
    return ["canonical", "counting-overwrite", "stable-buckets"]
  }
  return ["canonical", "stable-buckets"]
}

export const dnfInputSchema = z
  .object({
    mode: z
      .enum(["sort-three-values", "partition-around-pivot"])
      .default("sort-three-values"),
    variant: z
      .enum(["canonical", "counting-overwrite", "stable-buckets"])
      .default("canonical"),
    values: z
      .array(
        z
          .number({ message: "Every element must be a finite integer." })
          .int("Only integers are allowed.")
          .min(DNF_INPUT_LIMITS.minValue, "Value is below -999,999.")
          .max(DNF_INPUT_LIMITS.maxValue, "Value exceeds 999,999."),
      )
      .min(DNF_INPUT_LIMITS.minArrayLength)
      .max(
        DNF_INPUT_LIMITS.maxArrayLength,
        `Array length cannot exceed ${DNF_INPUT_LIMITS.maxArrayLength}.`,
      )
      .default([2, 0, 2, 1, 1, 0]),
    pivot: z
      .number({ message: "Pivot must be a finite integer." })
      .int("Pivot must be an integer.")
      .min(DNF_INPUT_LIMITS.minPivot)
      .max(DNF_INPUT_LIMITS.maxPivot)
      .default(1),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "sort-three-values") {
      if (data.pivot !== 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pivot"],
          message: `Pivot must equal 1 in "sort-three-values" mode.`,
        })
      }
      for (let i = 0; i < data.values.length; i++) {
        const v = data.values[i]!
        if (v !== 0 && v !== 1 && v !== 2) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["values", i],
            message: `Invalid value ${v} at index ${i}: "sort-three-values" accepts only 0, 1, and 2. Switch to Generalized 3-Way Partition for signed integers.`,
          })
        }
      }
    }
    if (
      data.mode === "partition-around-pivot" &&
      data.variant === "counting-overwrite"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["variant"],
        message: `Counting 2-pass overwrite only applies to restricted {0, 1, 2} sorting.`,
      })
    }
  })

export type DNFInput = z.infer<typeof dnfInputSchema>
