import { z } from "zod"
import {
  ARRAY_STORAGE_LIMITS,
  SHRINK_POLICIES,
  STORAGE_MODES,
  type ArrayStorageMode,
  type ShrinkPolicy,
} from "../../../structures/arrays/array-storage"
import type {
  DeletionMode,
  DeletionOperation,
  DeletionPositionPreset,
} from "../../../structures/arrays/array-deletion-state"

export const ARRAY_DELETION_INPUT_LIMITS = {
  ...ARRAY_STORAGE_LIMITS,
  defaultCapacity: 8,
  defaultDeletionIndex: 2,
  defaultTargetValue: 30,
} as const

export { SHRINK_POLICIES, STORAGE_MODES }

export const DELETION_MODE_OPTIONS: readonly {
  id: DeletionMode
  label: string
  description: string
}[] = [
  {
    id: "index",
    label: "By index (left shift)",
    description:
      "Remove the element at a valid index p and shift trailing elements [p+1..n-1] one slot left.",
  },
  {
    id: "first-occurrence",
    label: "First occurrence of value",
    description:
      "Scan left-to-right to locate the first element matching target v, then execute indexed deletion.",
  },
  {
    id: "all-occurrences",
    label: "All occurrences (compaction)",
    description:
      "Use read and write pointers for single-pass Θ(n) stable in-place compaction preserving surviving IDs.",
  },
] as const

export function normalizeDeletionMode(raw?: string): DeletionMode {
  if (raw === "first-occurrence" || raw === "first") {
    return "first-occurrence"
  }
  if (raw === "all-occurrences" || raw === "all") {
    return "all-occurrences"
  }
  return "index"
}

export function normalizeDeletionStorageMode(raw?: string): ArrayStorageMode {
  return raw === "dynamic" ? "dynamic" : "fixed"
}

export function normalizeShrinkPolicy(raw?: string): ShrinkPolicy {
  return raw === "quarter-full" ? "quarter-full" : "disabled"
}

export function resolveDeletionPositionPresetIndex(
  preset: DeletionPositionPreset,
  logicalLength: number,
  customIndex = 0,
): number {
  const n = Math.max(0, Math.trunc(logicalLength))
  if (n === 0) return 0
  switch (preset) {
    case "beginning":
      return 0
    case "middle":
      return Math.floor(n / 2)
    case "end":
      return n - 1
    case "custom":
      return Math.trunc(customIndex)
  }
}

export const deletionOperationSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("index"),
    index: z
      .number()
      .finite("Deletion index must be finite.")
      .int("Deletion index must be an integer.")
      .min(0, "Deletion index cannot be negative.")
      .max(ARRAY_DELETION_INPUT_LIMITS.maxArrayLength - 1),
  }),
  z.object({
    kind: z.literal("value"),
    value: z
      .number()
      .finite("Target value must be finite.")
      .int("Target value must be an integer.")
      .min(ARRAY_DELETION_INPUT_LIMITS.minValue)
      .max(ARRAY_DELETION_INPUT_LIMITS.maxValue),
    occurrence: z.enum(["first", "all"]),
  }),
])

export const arrayDeletionInputSchema = z
  .object({
    values: z
      .array(
        z
          .number()
          .finite("Elements must be finite numbers.")
          .int("Elements must be integers.")
          .min(ARRAY_DELETION_INPUT_LIMITS.minValue)
          .max(ARRAY_DELETION_INPUT_LIMITS.maxValue),
      )
      .min(ARRAY_DELETION_INPUT_LIMITS.minArrayLength)
      .max(ARRAY_DELETION_INPUT_LIMITS.maxArrayLength),
    capacity: z
      .number()
      .finite("Capacity must be finite.")
      .int("Capacity must be an integer.")
      .min(0, "Capacity cannot be negative.")
      .max(
        ARRAY_DELETION_INPUT_LIMITS.maxCapacity,
        `Capacity cannot exceed ${ARRAY_DELETION_INPUT_LIMITS.maxCapacity}.`,
      )
      .default(ARRAY_DELETION_INPUT_LIMITS.defaultCapacity),
    storageMode: z.enum(["fixed", "dynamic"]).default("fixed"),
    shrinkPolicy: z.enum(["disabled", "quarter-full"]).default("disabled"),
    operation: deletionOperationSchema.default({
      kind: "index",
      index: ARRAY_DELETION_INPUT_LIMITS.defaultDeletionIndex,
    }),
  })
  .superRefine((data, ctx) => {
    if (data.capacity < data.values.length) {
      ctx.addIssue({
        code: "custom",
        path: ["capacity"],
        message: `Allocated capacity (${data.capacity}) must be at least equal to logical length (${data.values.length}).`,
      })
    }
    if (data.operation.kind === "index") {
      if (data.values.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["operation", "index"],
          message:
            "Indexed deletion requires a non-empty array (0 <= index <= n - 1). Switch to deletion by value for an empty array.",
        })
      } else if (
        data.operation.index < 0 ||
        data.operation.index >= data.values.length
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["operation", "index"],
          message: `Deletion index (${data.operation.index}) must satisfy 0 <= index <= ${data.values.length - 1}.`,
        })
      }
    }
  })

export type ArrayDeletionInput = z.infer<typeof arrayDeletionInputSchema>

export function operationToDeletionMode(op: DeletionOperation): DeletionMode {
  if (op.kind === "index") return "index"
  return op.occurrence === "first" ? "first-occurrence" : "all-occurrences"
}
