import type { InputPresetId } from "../../../core/contracts"
import type {
  LinkedListInsertionMode,
  LinkedListKind,
} from "../../../structures/linked-list/types"

export const LINKED_LIST_INSERTION_CLASSIC_VALUES = [10, 20, 30, 40] as const

export interface LinkedListInsertionPreset {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  kind: LinkedListKind
  mode: LinkedListInsertionMode
  insertValue: number
  insertIndex?: number
  selectedNodeId?: string
  target?: number
}

export const LINKED_LIST_INSERTION_SCENARIO_PRESETS: readonly LinkedListInsertionPreset[] =
  [
    {
      id: "linked-list-insert-head",
      label: "Head insertion [10, 20, 30, 40] <- 5",
      description: "Fixture A: prepend 5 at head -> [5, 10, 20, 30, 40].",
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "head",
      insertValue: 5,
    },
    {
      id: "linked-list-insert-tail",
      label: "Tail insertion [10, 20, 30, 40] <- 50",
      description: "Fixture B: append 50 at tail -> [10, 20, 30, 40, 50].",
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "tail",
      insertValue: 50,
    },
    {
      id: "linked-list-insert-index",
      label: "Indexed insertion [10, 20, 30, 40] @ 2 <- 25",
      description: "Fixture C: insert 25 at index 2 -> [10, 20, 25, 30, 40].",
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "index",
      insertValue: 25,
      insertIndex: 2,
    },
    {
      id: "linked-list-insert-empty",
      label: "Empty list insertion [] @ 0 <- 42",
      description: "Fixture D: insert 42 into an empty list -> [42].",
      values: [],
      kind: "singly",
      mode: "index",
      insertValue: 42,
      insertIndex: 0,
    },
    {
      id: "linked-list-insert-after-value",
      label: "Insert after value 7: [7, 3, 7, 9] <- 8",
      description: "Fixture E: splice 8 after first matching 7 -> [7, 8, 3, 7, 9].",
      values: [7, 3, 7, 9],
      kind: "singly",
      mode: "after-value",
      insertValue: 8,
      target: 7,
    },
    {
      id: "linked-list-insert-sorted",
      label: "Sorted insertion [10, 20, 20, 30] <- 20",
      description: "Fixture F: stable sorted insert places new 20 after both existing 20s.",
      values: [10, 20, 20, 30],
      kind: "singly",
      mode: "sorted",
      insertValue: 20,
    },
    {
      id: "linked-list-doubly",
      label: "Doubly linked insertion",
      description: "Reciprocal prev/next rewiring between predecessor A and successor B.",
      values: [10, 20, 30, 40],
      kind: "doubly",
      mode: "index",
      insertValue: 25,
      insertIndex: 2,
    },
    {
      id: "linked-list-circular",
      label: "Circular boundary insertion",
      description: "Preserve tail.next = head when inserting at head, tail, or interior.",
      values: [10, 20, 30, 40],
      kind: "circular-singly",
      mode: "head",
      insertValue: 5,
    },
  ]

export function getLinkedListInsertionPreset(
  presetId: string,
): LinkedListInsertionPreset | undefined {
  return LINKED_LIST_INSERTION_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
