import type { InputPresetId } from "../../../core/contracts"
import type {
  LinkedListDeletionMode,
  LinkedListKind,
} from "../../../structures/linked-list/types"

export const LINKED_LIST_DELETION_CLASSIC_VALUES = [10, 20, 30, 40] as const

export interface LinkedListDeletionPreset {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  kind: LinkedListKind
  mode: LinkedListDeletionMode
  deleteIndex?: number
  target?: number
}

export const LINKED_LIST_DELETION_SCENARIO_PRESETS: readonly LinkedListDeletionPreset[] =
  [
    {
      id: "linked-list-delete-head",
      label: "Delete head [10, 20, 30, 40]",
      description: "Fixture A: unlink head 10 -> [20, 30, 40].",
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "head",
    },
    {
      id: "linked-list-delete-tail",
      label: "Delete tail [10, 20, 30, 40]",
      description: "Fixture B: unlink tail 40 -> [10, 20, 30].",
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "tail",
    },
    {
      id: "linked-list-delete-index",
      label: "Delete index 2 [10, 20, 30, 40]",
      description: "Fixture C: unlink index 2 (30) -> [10, 20, 40].",
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "index",
      deleteIndex: 2,
    },
    {
      id: "linked-list-delete-first",
      label: "Delete first 7 [7, 3, 7, 9, 7]",
      description: "Fixture D: unlink only first 7 -> [3, 7, 9, 7].",
      values: [7, 3, 7, 9, 7],
      kind: "singly",
      mode: "first-value",
      target: 7,
    },
    {
      id: "linked-list-delete-all",
      label: "Delete all 7s [7, 3, 7, 9, 7]",
      description: "Fixture E: single-pass pointer removal -> [3, 9].",
      values: [7, 3, 7, 9, 7],
      kind: "singly",
      mode: "all-values",
      target: 7,
    },
    {
      id: "linked-list-delete-all-empty",
      label: "Delete all 5s [5, 5, 5]",
      description: "Fixture F: all nodes match and release -> [].",
      values: [5, 5, 5],
      kind: "singly",
      mode: "all-values",
      target: 5,
    },
    {
      id: "linked-list-delete-singleton",
      label: "Singleton delete head [42]",
      description: "Fixture G: deleting sole node resets head = null, tail = null.",
      values: [42],
      kind: "singly",
      mode: "head",
    },
    {
      id: "linked-list-delete-missing",
      label: "Absent target 99 [10, 20, 30]",
      description: "Fixture H: returns not-found with topology preserved.",
      values: [10, 20, 30],
      kind: "singly",
      mode: "first-value",
      target: 99,
    },
    {
      id: "linked-list-doubly",
      label: "Doubly linked tail deletion",
      description: "Use tail.prev directly in Θ(1) without forward predecessor search.",
      values: [10, 20, 30, 40],
      kind: "doubly",
      mode: "tail",
    },
    {
      id: "linked-list-circular",
      label: "Circular boundary deletion",
      description: "Delete head/all safely using original-size ring bound.",
      values: [7, 3, 7, 9, 7],
      kind: "circular-singly",
      mode: "all-values",
      target: 7,
    },
  ]

export function getLinkedListDeletionPreset(
  presetId: string,
): LinkedListDeletionPreset | undefined {
  return LINKED_LIST_DELETION_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
