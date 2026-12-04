import type { InputPresetId } from "../../../core/contracts"
import type { ArrayStorageMode } from "../../../structures/arrays/array-storage"

export const ARRAY_INSERTION_CLASSIC_VALUES = [10, 20, 30, 40, 50] as const
export const ARRAY_INSERTION_CLASSIC_CAPACITY = 8
export const ARRAY_INSERTION_CLASSIC_INDEX = 2
export const ARRAY_INSERTION_CLASSIC_VALUE = 35

export interface ArrayInsertionPresetSpec {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  capacity: number
  insertionIndex: number
  insertionValue: number
  storageMode: ArrayStorageMode
}

export const ARRAY_INSERTION_SCENARIO_PRESETS: readonly ArrayInsertionPresetSpec[] =
  [
    {
      id: "insertion-basic",
      label: "Basic [10, 20, 30, 40, 50] (Cap 8)",
      description: "Insert 35 at middle index 2 requiring 3 right shifts.",
      values: [...ARRAY_INSERTION_CLASSIC_VALUES],
      capacity: 8,
      insertionIndex: 2,
      insertionValue: 35,
      storageMode: "fixed",
    },
    {
      id: "fixed-full",
      label: "Full [10, 20, 30, 40] (Cap 4, Fixed)",
      description: "Fixed-capacity full array demonstrating safe overflow rejection.",
      values: [10, 20, 30, 40],
      capacity: 4,
      insertionIndex: 2,
      insertionValue: 25,
      storageMode: "fixed",
    },
    {
      id: "dynamic-full",
      label: "Dynamic Full [10, 20, 30, 40] (Cap 4)",
      description: "Dynamic 2x capacity expansion to 8 slots, relocation copy, and middle insertion.",
      values: [10, 20, 30, 40],
      capacity: 4,
      insertionIndex: 2,
      insertionValue: 25,
      storageMode: "dynamic",
    },
    {
      id: "duplicates-array",
      label: "Duplicates [4, 2, 4, 7, 4] (Cap 8)",
      description: "Insert duplicate 4 at index 1 while preserving stable original IDs.",
      values: [4, 2, 4, 7, 4],
      capacity: 8,
      insertionIndex: 1,
      insertionValue: 4,
      storageMode: "fixed",
    },
    {
      id: "negative-values",
      label: "Negatives [-10, -5, -2, -1] (Cap 8)",
      description: "Insert -7 at index 1 across negative signed values.",
      values: [-10, -5, -2, -1],
      capacity: 8,
      insertionIndex: 1,
      insertionValue: -7,
      storageMode: "fixed",
    },
    {
      id: "mixed",
      label: "Mixed [-5, 0, 8, -2, 14] (Cap 8)",
      description: "Signed sequence verifying 0 is treated as a value, never an empty slot.",
      values: [-5, 0, 8, -2, 14],
      capacity: 8,
      insertionIndex: 1,
      insertionValue: 0,
      storageMode: "fixed",
    },
    {
      id: "single-element",
      label: "Singleton [42] (Cap 2)",
      description: "Insert 99 at beginning (index 0) before [42].",
      values: [42],
      capacity: 2,
      insertionIndex: 0,
      insertionValue: 99,
      storageMode: "fixed",
    },
    {
      id: "empty-array",
      label: "Empty [] (Cap 4)",
      description: "Zero-shift direct write at index 0 into pre-allocated capacity 4.",
      values: [],
      capacity: 4,
      insertionIndex: 0,
      insertionValue: 42,
      storageMode: "fixed",
    },
    {
      id: "empty-zero-cap",
      label: "Zero capacity [] (Cap 0, Dynamic)",
      description: "Expands empty zero-capacity dynamic buffer to capacity 1 on first append.",
      values: [],
      capacity: 0,
      insertionIndex: 0,
      insertionValue: 42,
      storageMode: "dynamic",
    },
  ]

export function getArrayInsertionPreset(
  id: string,
): ArrayInsertionPresetSpec | undefined {
  return ARRAY_INSERTION_SCENARIO_PRESETS.find((p) => p.id === id)
}
