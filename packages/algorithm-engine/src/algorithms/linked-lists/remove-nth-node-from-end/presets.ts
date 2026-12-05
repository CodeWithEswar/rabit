import type { InputPresetId } from "../../../core/contracts"
import type { RemoveNthStrategy } from "../../../structures/linked-list/types"

export interface RemoveNthPresetSpec {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  requestedN: number
  strategy: RemoveNthStrategy
}

export const REMOVE_NTH_CLASSIC_VALUES = [10, 20, 30, 40, 50]

export const REMOVE_NTH_SCENARIO_PRESETS: readonly RemoveNthPresetSpec[] = [
  {
    id: "linked-list-nth-classic",
    label: "Interior Removal [10,20,30,40,50], N=2",
    description: "Classic interior removal detaching N4 (40) -> [10, 20, 30, 50].",
    values: [10, 20, 30, 40, 50],
    requestedN: 2,
    strategy: "one-pass",
  },
  {
    id: "linked-list-nth-head",
    label: "Head Removal [10,20,30,40], N=4",
    description: "Fast reaches null during initial N-gap advance -> removes head N1.",
    values: [10, 20, 30, 40],
    requestedN: 4,
    strategy: "one-pass",
  },
  {
    id: "linked-list-nth-tail",
    label: "Tail Removal [10,20,30,40], N=1",
    description: "Removes terminal node N4 and updates tail = N3 with N3.next = null.",
    values: [10, 20, 30, 40],
    requestedN: 1,
    strategy: "one-pass",
  },
  {
    id: "linked-list-nth-singleton",
    label: "Singleton [42], N=1",
    description: "Removes the only node cleanly -> head = null, tail = null, size = 0.",
    values: [42],
    requestedN: 1,
    strategy: "one-pass",
  },
  {
    id: "linked-list-nth-duplicates",
    label: "Duplicate Values [7,7,7,7], N=2",
    description: "Verifies exact NodeId N3 removal rather than matching value.",
    values: [7, 7, 7, 7],
    requestedN: 2,
    strategy: "one-pass",
  },
  {
    id: "linked-list-nth-signed",
    label: "Signed Negatives [-5,0,-3,8], N=3",
    description: "Handles zero and negative integer node payloads cleanly -> [-5, -3, 8].",
    values: [-5, 0, -3, 8],
    requestedN: 3,
    strategy: "one-pass",
  },
]

export function getRemoveNthPreset(
  presetId?: InputPresetId | string,
): RemoveNthPresetSpec | undefined {
  return REMOVE_NTH_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
