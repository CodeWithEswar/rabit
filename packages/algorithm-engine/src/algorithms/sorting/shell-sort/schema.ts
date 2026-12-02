import { z } from "zod"

export const SHELL_SORT_INPUT_LIMITS = {
  defaultArrayLength: 12,
  minArrayLength: 0,
  maxArrayLength: 128,
  minValue: -999_999,
  maxValue: 999_999,
} as const

export const shellSortInputSchema = z.object({
  values: z
    .array(
      z
        .number()
        .refine((val) => Number.isSafeInteger(val), "Elements must be safe integers.")
        .min(
          SHELL_SORT_INPUT_LIMITS.minValue,
          `Values must be >= ${SHELL_SORT_INPUT_LIMITS.minValue}.`,
        )
        .max(
          SHELL_SORT_INPUT_LIMITS.maxValue,
          `Values must be <= ${SHELL_SORT_INPUT_LIMITS.maxValue}.`,
        ),
    )
    .min(SHELL_SORT_INPUT_LIMITS.minArrayLength)
    .max(SHELL_SORT_INPUT_LIMITS.maxArrayLength),
  gaps: z
    .array(
      z
        .number()
        .refine((val) => Number.isSafeInteger(val) && val > 0, "Gaps must be positive integers."),
    )
    .optional(),
})

export type ShellSortInput = z.infer<typeof shellSortInputSchema>
