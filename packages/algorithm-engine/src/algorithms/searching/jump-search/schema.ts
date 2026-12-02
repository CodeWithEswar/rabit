import { z } from "zod"
import {
  BINARY_SEARCH_INPUT_LIMITS,
  findFirstUnsortedViolation,
} from "../binary-search/schema"
import { resolveJumpSize } from "./jump-size"
import { JUMP_SEARCH_CLASSIC_TARGET } from "./presets"

export const JUMP_SEARCH_INPUT_LIMITS = {
  ...BINARY_SEARCH_INPUT_LIMITS,
  defaultTarget: JUMP_SEARCH_CLASSIC_TARGET,
} as const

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
      JUMP_SEARCH_INPUT_LIMITS.minValue,
      `${label} must be >= ${JUMP_SEARCH_INPUT_LIMITS.minValue}.`,
    )
    .max(
      JUMP_SEARCH_INPUT_LIMITS.maxValue,
      `${label} must be <= ${JUMP_SEARCH_INPUT_LIMITS.maxValue}.`,
    )

export const jumpSearchInputSchema = z
  .object({
    values: z
      .array(safeBoundedIntSchema("Element"))
      .min(JUMP_SEARCH_INPUT_LIMITS.minArrayLength)
      .max(
        JUMP_SEARCH_INPUT_LIMITS.maxArrayLength,
        `Input array length cannot exceed ${JUMP_SEARCH_INPUT_LIMITS.maxArrayLength}.`,
      ),
    target: safeBoundedIntSchema("Target"),
    strategy: z.enum(["automatic", "custom"]).default("automatic"),
    customJumpSize: z.number().optional(),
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
    if (data.strategy === "custom" || data.customJumpSize !== undefined) {
      const check = resolveJumpSize(
        data.values.length,
        data.strategy,
        data.customJumpSize,
      )
      if (!check.ok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["customJumpSize"],
          message: check.error ?? "Invalid custom jump size.",
        })
      }
    }
  })

export type JumpSearchInput = z.infer<typeof jumpSearchInputSchema>
