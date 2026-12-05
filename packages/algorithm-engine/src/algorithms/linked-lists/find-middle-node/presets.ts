import type { InputPresetId } from "../../../core/contracts"
import type {
  FindMiddleNodePolicy,
  FindMiddleNodeStrategy,
  LinkedListKind,
} from "../../../structures/linked-list/types"

export interface FindMiddleNodePresetSpec {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  kind: LinkedListKind
  policy: FindMiddleNodePolicy
  strategy: FindMiddleNodeStrategy
}

export const FIND_MIDDLE_NODE_CLASSIC_VALUES = [10, 20, 30, 40, 50]

export const FIND_MIDDLE_NODE_SCENARIO_PRESETS: readonly FindMiddleNodePresetSpec[] =
  [
    {
      id: "linked-list-middle-odd",
      label: "Odd [10, 20, 30, 40, 50]",
      description: "Five-node odd linear list returning N3 (value 30, index 2).",
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      policy: "second",
      strategy: "fast-slow",
    },
    {
      id: "linked-list-middle-even",
      label: "Even [10, 20, 30, 40, 50, 60]",
      description:
        "Six-node even linear list contrasting first middle (30 @ 2) and second middle (40 @ 3).",
      values: [10, 20, 30, 40, 50, 60],
      kind: "singly",
      policy: "second",
      strategy: "fast-slow",
    },
    {
      id: "linked-list-middle-duplicates",
      label: "Duplicates [7, 7, 7, 7]",
      description: "Identical values verifying identity selection (N2 first / N3 second).",
      values: [7, 7, 7, 7],
      kind: "singly",
      policy: "first",
      strategy: "fast-slow",
    },
    {
      id: "linked-list-middle-singleton",
      label: "Singleton [42]",
      description: "Single-node list returning N1 (index 0) under both policies.",
      values: [42],
      kind: "singly",
      policy: "second",
      strategy: "fast-slow",
    },
    {
      id: "linked-list-middle-empty",
      label: "Empty []",
      description: "Zero-node list returning null with zero reference reads.",
      values: [],
      kind: "singly",
      policy: "second",
      strategy: "fast-slow",
    },
    {
      id: "linked-list-doubly",
      label: "Doubly Linear [12, 24, 36, 48, 60]",
      description: "Doubly linked linear list traversed strictly via forward next links.",
      values: [12, 24, 36, 48, 60],
      kind: "doubly",
      policy: "second",
      strategy: "fast-slow",
    },
  ]

export function getFindMiddleNodePreset(
  presetId?: InputPresetId | string,
): FindMiddleNodePresetSpec | undefined {
  return FIND_MIDDLE_NODE_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
