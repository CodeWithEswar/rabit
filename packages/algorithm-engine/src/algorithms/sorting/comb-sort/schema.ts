import { z } from "zod"

export const COMB_SORT_INPUT_LIMITS = {
  defaultArrayLength: 12,
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999_999,
  maxValue: 999_999,
  minShrinkFactor: 1.1,
  maxShrinkFactor: 2.0,
  defaultShrinkFactor: 1.3,
} as const

export const combSortInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .refine((val) => Number.isSafeInteger(val), "Elements must be safe integers.")
        .min(
          COMB_SORT_INPUT_LIMITS.minValue,
          `Values must be >= ${COMB_SORT_INPUT_LIMITS.minValue}.`,
        )
        .max(
          COMB_SORT_INPUT_LIMITS.maxValue,
          `Values must be <= ${COMB_SORT_INPUT_LIMITS.maxValue}.`,
        ),
    )
    .min(COMB_SORT_INPUT_LIMITS.minArrayLength)
    .max(COMB_SORT_INPUT_LIMITS.maxArrayLength),
  shrinkFactor: z
    .number()
    .refine(
      (val) => Number.isFinite(val) && !Number.isNaN(val),
      "Shrink factor must be a finite number.",
    )
    .min(
      COMB_SORT_INPUT_LIMITS.minShrinkFactor,
      `Shrink factor must be >= ${COMB_SORT_INPUT_LIMITS.minShrinkFactor}.`,
    )
    .max(
      COMB_SORT_INPUT_LIMITS.maxShrinkFactor,
      `Shrink factor must be <= ${COMB_SORT_INPUT_LIMITS.maxShrinkFactor}.`,
    )
    .optional(),
})

export type CombSortInput = z.infer<typeof combSortInputSchema>
