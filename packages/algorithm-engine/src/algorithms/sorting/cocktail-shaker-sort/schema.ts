import { z } from "zod"

export const COCKTAIL_SORT_INPUT_LIMITS = {
  defaultArrayLength: 12,
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999_999,
  maxValue: 999_999,
} as const

export const cocktailSortInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .refine((val) => Number.isSafeInteger(val), "Elements must be safe integers.")
        .min(
          COCKTAIL_SORT_INPUT_LIMITS.minValue,
          `Values must be >= ${COCKTAIL_SORT_INPUT_LIMITS.minValue}.`,
        )
        .max(
          COCKTAIL_SORT_INPUT_LIMITS.maxValue,
          `Values must be <= ${COCKTAIL_SORT_INPUT_LIMITS.maxValue}.`,
        ),
    )
    .min(COCKTAIL_SORT_INPUT_LIMITS.minArrayLength)
    .max(COCKTAIL_SORT_INPUT_LIMITS.maxArrayLength),
})

export type CocktailSortInput = z.infer<typeof cocktailSortInputSchema>
