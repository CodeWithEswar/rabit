import type { InputPresetId } from "../../../core/contracts"
import type {
  LinkedListKind,
  LinkedListTraversalDirection,
  LinkedListTraversalOperation,
} from "../../../structures/linked-list/types"

export const LINKED_LIST_TRAVERSAL_CLASSIC_VALUES = [10, 20, 30, 40, 50] as const

export interface LinkedListScenarioPreset {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  kind: LinkedListKind
  direction: LinkedListTraversalDirection
  operation: LinkedListTraversalOperation
  target?: number
  visitLimit?: number
}

export const LINKED_LIST_TRAVERSAL_SCENARIO_PRESETS: readonly LinkedListScenarioPreset[] =
  [
    {
      id: "linked-list-basic",
      label: "Basic [10, 20, 30, 40, 50]",
      description: "Linear singly linked list walking N1 → N2 → N3 → N4 → N5 → null.",
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      direction: "forward",
      operation: "visit",
      visitLimit: 3,
    },
    {
      id: "linked-list-doubly",
      label: "Doubly linked [12, 7, 25, 9, 18, 4]",
      description: "Reciprocal next/prev links supporting both forward and backward walks.",
      values: [12, 7, 25, 9, 18, 4],
      kind: "doubly",
      direction: "forward",
      operation: "sum",
    },
    {
      id: "linked-list-circular",
      label: "Circular [10, 20, 30, 40]",
      description: "Circular singly list terminating only upon returning to head N1.",
      values: [10, 20, 30, 40],
      kind: "circular-singly",
      direction: "forward",
      operation: "sum",
    },
    {
      id: "linked-list-duplicates",
      label: "Duplicates [7, 3, 7, 9, 7]",
      description: "Distinct node identities holding duplicate target value 7.",
      values: [7, 3, 7, 9, 7],
      kind: "singly",
      direction: "forward",
      operation: "frequency",
      target: 7,
    },
    {
      id: "linked-list-signed",
      label: "Signed [4, -2, 8, -5, 0]",
      description: "Signed negative, positive, and zero values testing min/max/sum.",
      values: [4, -2, 8, -5, 0],
      kind: "doubly",
      direction: "forward",
      operation: "min",
    },
    {
      id: "all-equal",
      label: "All equal [5, 5, 5, 5]",
      description: "Stable node identity retention when every value ties at 5.",
      values: [5, 5, 5, 5],
      kind: "singly",
      direction: "forward",
      operation: "first-occurrence",
      target: 5,
    },
    {
      id: "linked-list-singleton",
      label: "Singleton [42]",
      description: "Single-node list where head === tail (and self-loop if circular).",
      values: [42],
      kind: "singly",
      direction: "forward",
      operation: "visit",
    },
    {
      id: "empty-array",
      label: "Empty []",
      description: "Null head and tail executing 0 value reads and 0 reference reads.",
      values: [],
      kind: "singly",
      direction: "forward",
      operation: "visit",
    },
  ]

export function getLinkedListTraversalPreset(
  presetId: InputPresetId,
): LinkedListScenarioPreset | undefined {
  return LINKED_LIST_TRAVERSAL_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
