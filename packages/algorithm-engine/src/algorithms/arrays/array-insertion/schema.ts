import { z } from "zod"
import {
  ARRAY_STORAGE_LIMITS,
  STORAGE_MODES,
  type ArrayStorageMode,
} from "../../../structures/arrays/array-storage"
import type { InsertionPositionPreset } from "../../../structures/arrays/array-insertion-state"

export const ARRAY_INSERTION_INPUT_LIMITS = {
  ...ARRAY_STORAGE_LIMITS,
  defaultCapacity: 8,
  defaultInsertionIndex: 2,
  defaultInsertionValue: 35,
} as const

export { STORAGE_MODES }

export function normalizeStorageMode(raw?: string): ArrayStorageMode {
  return raw === "dynamic" ? "dynamic" : "fixed"
}

export function resolvePositionPresetIndex(
  preset: InsertionPositionPreset,
  logicalLength: number,
  customIndex = 0,
): number {
  const n = Math.max(0, Math.trunc(logicalLength))
  switch (preset) {
    case "beginning":
      return 0
    case "middle":
      return Math.floor(n / 2)
    case "end":
      return n
    case "custom":
      return Math.trunc(customIndex)
  }
}

export const arrayInsertionInputSchema = z
  .object({
    values: z
      .array(
        z
          .number()
          .finite("Elements must be finite numbers.")
          .int("Elements must be integers.")
          .min(ARRAY_INSERTION_INPUT_LIMITS.minValue)
          .max(ARRAY_INSERTION_INPUT_LIMITS.maxValue),
      )
      .min(ARRAY_INSERTION_INPUT_LIMITS.minArrayLength)
      .max(ARRAY_INSERTION_INPUT_LIMITS.maxArrayLength),
    capacity: z
      .number()
      .finite("Capacity must be finite.")
      .int("Capacity must be an integer.")
      .min(0, "Capacity cannot be negative.")
      .max(
        ARRAY_INSERTION_INPUT_LIMITS.maxCapacity,
        `Capacity cannot exceed ${ARRAY_INSERTION_INPUT_LIMITS.maxCapacity}.`,
      )
      .default(ARRAY_INSERTION_INPUT_LIMITS.defaultCapacity),
    insertionIndex: z
      .number()
      .finite("Insertion index must be finite.")
      .int("Insertion index must be an integer.")
      .min(0, "Insertion index cannot be negative.")
      .max(ARRAY_INSERTION_INPUT_LIMITS.maxArrayLength)
      .default(ARRAY_INSERTION_INPUT_LIMITS.defaultInsertionIndex),
    insertionValue: z
      .number()
      .finite("Insertion value must be finite.")
      .int("Insertion value must be an integer.")
      .min(ARRAY_INSERTION_INPUT_LIMITS.minValue)
      .max(ARRAY_INSERTION_INPUT_LIMITS.maxValue)
      .default(ARRAY_INSERTION_INPUT_LIMITS.defaultInsertionValue),
    storageMode: z.enum(["fixed", "dynamic"]).default("fixed"),
  })
  .superRefine((data, ctx) => {
    if (data.capacity < data.values.length) {
      ctx.addIssue({
        code: "custom",
        path: ["capacity"],
        message: `Allocated capacity (${data.capacity}) must be at least equal to logical length (${data.values.length}).`,
      })
    }
    if (data.insertionIndex < 0 || data.insertionIndex > data.values.length) {
      ctx.addIssue({
        code: "custom",
        path: ["insertionIndex"],
        message: `Insertion index (${data.insertionIndex}) must satisfy 0 <= index <= ${data.values.length}.`,
      })
    }
  })

export type ArrayInsertionInput = z.infer<typeof arrayInsertionInputSchema>
