import { z } from "zod"
import { ARRAY_STORAGE_LIMITS } from "../../../structures/arrays/array-storage"
import type {
  ReversalRangeMode,
  ReversalStrategy,
} from "../../../structures/arrays/array-reversal-state"

export const ARRAY_REVERSAL_INPUT_LIMITS = {
  ...ARRAY_STORAGE_LIMITS,
  defaultCapacity: 8,
} as const

export const REVERSAL_STRATEGY_OPTIONS: readonly {
  id: ReversalStrategy
  label: string
  description: string
}[] = [
  {
    id: "iterative",
    label: "Iterative two pointers",
    description:
      "Swaps inward symmetric pairs in-place using O(1) auxiliary space and O(n) time.",
  },
  {
    id: "recursive",
    label: "Recursive reversal",
    description:
      "Swaps outer bounds and recurses inward on [left+1..right-1], allocating O(n) call-stack frames.",
  },
  {
    id: "out-of-place",
    label: "Out-of-place copy",
    description:
      "Allocates an auxiliary output buffer B of full capacity C and writes reflected elements while preserving A.",
  },
] as const

export function normalizeReversalStrategy(raw?: string): ReversalStrategy {
  if (raw === "recursive") return "recursive"
  if (raw === "out-of-place") return "out-of-place"
  return "iterative"
}

export const reversalRangeSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("full"),
  }),
  z.object({
    kind: z.literal("partial"),
    start: z
      .number()
      .finite("Range start must be finite.")
      .int("Range start must be an integer.")
      .min(0, "Range start cannot be negative."),
    end: z
      .number()
      .finite("Range end must be finite.")
      .int("Range end must be an integer.")
      .min(0, "Range end cannot be negative."),
  }),
])

export const arrayReversalInputSchema = z
  .object({
    values: z
      .array(
        z
          .number()
          .finite("Array elements must be finite numbers.")
          .int("Array Reversal expects integer element values.")
          .min(
            ARRAY_REVERSAL_INPUT_LIMITS.minValue,
            `Values must be >= ${ARRAY_REVERSAL_INPUT_LIMITS.minValue}.`,
          )
          .max(
            ARRAY_REVERSAL_INPUT_LIMITS.maxValue,
            `Values must be <= ${ARRAY_REVERSAL_INPUT_LIMITS.maxValue}.`,
          ),
      )
      .min(ARRAY_REVERSAL_INPUT_LIMITS.minArrayLength)
      .max(
        ARRAY_REVERSAL_INPUT_LIMITS.maxArrayLength,
        `Logical array length cannot exceed ${ARRAY_REVERSAL_INPUT_LIMITS.maxArrayLength}.`,
      ),
    capacity: z
      .number()
      .finite("Capacity must be finite.")
      .int("Capacity must be an integer.")
      .min(0, "Capacity cannot be negative.")
      .max(
        ARRAY_REVERSAL_INPUT_LIMITS.maxCapacity,
        `Capacity cannot exceed ${ARRAY_REVERSAL_INPUT_LIMITS.maxCapacity}.`,
      )
      .optional(),
    strategy: z.enum(["iterative", "recursive", "out-of-place"]).default("iterative"),
    rangeMode: reversalRangeSchema.default({ kind: "full" }),
  })
  .superRefine((val, ctx) => {
    const n = val.values.length
    const capacity = val.capacity ?? Math.max(n, ARRAY_REVERSAL_INPUT_LIMITS.defaultCapacity)
    if (capacity < n) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["capacity"],
        message: `Allocated capacity (${capacity}) cannot be smaller than logical length (${n}).`,
      })
    }
    if (val.rangeMode.kind === "partial") {
      if (n === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rangeMode"],
          message: "Partial range reversal requires a non-empty array (n >= 1).",
        })
        return
      }
      if (val.rangeMode.start < 0 || val.rangeMode.start >= n) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rangeMode", "start"],
          message: `Range start (${val.rangeMode.start}) must satisfy 0 <= start < ${n}.`,
        })
      }
      if (val.rangeMode.end < 0 || val.rangeMode.end >= n) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rangeMode", "end"],
          message: `Range end (${val.rangeMode.end}) must satisfy 0 <= end < ${n}.`,
        })
      }
      if (val.rangeMode.start > val.rangeMode.end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rangeMode"],
          message: `Range start (${val.rangeMode.start}) cannot exceed range end (${val.rangeMode.end}).`,
        })
      }
    }
  })

export interface ArrayReversalInput {
  values: number[]
  capacity?: number
  strategy: ReversalStrategy
  rangeMode: ReversalRangeMode
}
