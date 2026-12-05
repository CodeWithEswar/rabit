import type { InputPresetId } from "../../../core/contracts"
import type {
  LinkedListKind,
  LinkedListReversalMode,
} from "../../../structures/linked-list/types"

export const LINKED_LIST_REVERSAL_CLASSIC_VALUES = [10, 20, 30, 40] as const

export interface LinkedListReversalPreset {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  kind: LinkedListKind
  mode: LinkedListReversalMode
  sublistStart?: number
  sublistEnd?: number
}

export const LINKED_LIST_REVERSAL_SCENARIO_PRESETS: readonly LinkedListReversalPreset[] =
  [
    {
      id: "linked-list-reverse-classic",
      label: "Iterative [10, 20, 30, 40]",
      description: "Fixture A: classic 4-node reversal -> [40, 30, 20, 10].",
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "iterative-singly",
    },
    {
      id: "linked-list-reverse-empty",
      label: "Empty list []",
      description: "Fixture B: reversing an empty list is a clean no-op -> [].",
      values: [],
      kind: "singly",
      mode: "iterative-singly",
    },
    {
      id: "linked-list-reverse-singleton",
      label: "Singleton [42]",
      description: "Fixture C: single-node list preserves head === tail -> [42].",
      values: [42],
      kind: "singly",
      mode: "iterative-singly",
    },
    {
      id: "linked-list-reverse-duplicates",
      label: "Duplicates [7, 3, 7, 9]",
      description: "Fixture D: duplicate 7s swap logical positions while keeping distinct NodeIds -> [9, 7, 3, 7].",
      values: [7, 3, 7, 9],
      kind: "singly",
      mode: "iterative-singly",
    },
    {
      id: "linked-list-reverse-sublist",
      label: "Sublist [1, 5) on [10..60]",
      description: "Fixture E: reverse half-open range [1, 5) -> [10, 50, 40, 30, 20, 60].",
      values: [10, 20, 30, 40, 50, 60],
      kind: "singly",
      mode: "sublist",
      sublistStart: 1,
      sublistEnd: 5,
    },
    {
      id: "linked-list-reverse-sublist-full",
      label: "Sublist [0, 4) full range",
      description: "Fixture F: [0, 4) on [10, 20, 30, 40] -> [40, 30, 20, 10].",
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "sublist",
      sublistStart: 0,
      sublistEnd: 4,
    },
    {
      id: "linked-list-reverse-sublist-noop",
      label: "Sublist [2, 2) empty range",
      description: "Fixture G: empty interval [2, 2) leaves list unchanged.",
      values: [10, 20, 30, 40],
      kind: "singly",
      mode: "sublist",
      sublistStart: 2,
      sublistEnd: 2,
    },
    {
      id: "linked-list-doubly",
      label: "Doubly linked reversal",
      description: "Swap next/prev fields cleanly while following originalNext.",
      values: [10, 20, 30, 40],
      kind: "doubly",
      mode: "iterative-doubly",
    },
    {
      id: "linked-list-circular",
      label: "Circular singly reversal",
      description: "Reverse circular ring preserving tail.next = head.",
      values: [10, 20, 30, 40],
      kind: "circular-singly",
      mode: "circular-singly",
    },
  ]

export function getLinkedListReversalPreset(
  presetId: string,
): LinkedListReversalPreset | undefined {
  return LINKED_LIST_REVERSAL_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
