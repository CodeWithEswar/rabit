import type { InputPresetId } from "../../../core/contracts"
import type {
  ArrayStorageMode,
  ShrinkPolicy,
} from "../../../structures/arrays/array-storage"
import type { DeletionOperation } from "../../../structures/arrays/array-deletion-state"

export const ARRAY_DELETION_CLASSIC_VALUES = [10, 20, 30, 40, 50] as const
export const ARRAY_DELETION_CLASSIC_CAPACITY = 8
export const ARRAY_DELETION_CLASSIC_INDEX = 2

export interface ArrayDeletionScenarioPreset {
  id: InputPresetId
  label: string
  values: readonly number[]
  capacity: number
  operation: DeletionOperation
  storageMode: ArrayStorageMode
  shrinkPolicy: ShrinkPolicy
  description: string
}

export const ARRAY_DELETION_SCENARIO_PRESETS: readonly ArrayDeletionScenarioPreset[] =
  [
    {
      id: "deletion-basic",
      label: "Basic [10, 20, 30, 40, 50] · index 2",
      values: [10, 20, 30, 40, 50],
      capacity: 8,
      operation: { kind: "index", index: 2 },
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      description:
        "Middle indexed deletion removing 30 at index 2 with 2 left shifts inside capacity 8.",
    },
    {
      id: "deletion-duplicates",
      label: "Duplicates [4, 7, 4, 9, 4, 2] · remove all 4",
      values: [4, 7, 4, 9, 4, 2],
      capacity: 8,
      operation: { kind: "value", value: 4, occurrence: "all" },
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      description:
        "Stable compaction removing all occurrences of 4 (original indices 0, 2, 4) into [7, 9, 2].",
    },
    {
      id: "deletion-all-matching",
      label: "All matching [5, 5, 5, 5] · remove all 5",
      values: [5, 5, 5, 5],
      capacity: 8,
      operation: { kind: "value", value: 5, occurrence: "all" },
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      description:
        "All logical elements match target 5 -> zero compaction writes and 4 slot clears to length 0.",
    },
    {
      id: "deletion-no-matching",
      label: "No matching [10, 20, 30, 40] · target 99",
      values: [10, 20, 30, 40],
      capacity: 8,
      operation: { kind: "value", value: 99, occurrence: "first" },
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      description:
        "Absent target 99 triggers linear scan without mutating array or shrinking storage.",
    },
    {
      id: "negative-values",
      label: "Negative [-10, -5, -2, -1] · index 1",
      values: [-10, -5, -2, -1],
      capacity: 8,
      operation: { kind: "index", index: 1 },
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      description:
        "Signed negative integers preserving element identities during indexed left shifting.",
    },
    {
      id: "mixed",
      label: "Mixed [-5, 0, 8, -2, 14] · index 2",
      values: [-5, 0, 8, -2, 14],
      capacity: 8,
      operation: { kind: "index", index: 2 },
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      description:
        "Zero and signed values confirming EMPTY slot sentinel never collides with integer 0.",
    },
    {
      id: "deletion-shrink-threshold",
      label: "Shrink threshold [10..50] · Cap 16 -> 8",
      values: [10, 20, 30, 40, 50],
      capacity: 16,
      operation: { kind: "index", index: 2 },
      storageMode: "dynamic",
      shrinkPolicy: "quarter-full",
      description:
        "After deleting index 2 (n: 5 -> 4 in Cap 16), 4n <= C triggers quarter-full shrink 16 -> 8.",
    },
    {
      id: "single-element",
      label: "Singleton [42] · Cap 4 · index 0",
      values: [42],
      capacity: 4,
      operation: { kind: "index", index: 0 },
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      description:
        "Deleting sole element leaves empty logical array [] while preserving capacity 4 in fixed mode.",
    },
    {
      id: "empty-array",
      label: "Empty [] · Cap 4 · value 10",
      values: [],
      capacity: 4,
      operation: { kind: "value", value: 10, occurrence: "first" },
      storageMode: "fixed",
      shrinkPolicy: "disabled",
      description:
        "Empty array value deletion immediately returns not-found with 0 reads, 0 writes, and 0 clears.",
    },
  ] as const

export function getArrayDeletionPreset(
  id: InputPresetId,
): ArrayDeletionScenarioPreset | undefined {
  return ARRAY_DELETION_SCENARIO_PRESETS.find((preset) => preset.id === id)
}
