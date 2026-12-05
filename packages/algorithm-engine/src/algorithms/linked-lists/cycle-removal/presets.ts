import type { InputPresetId } from "../../../core/contracts"
import type { LinkedListKind } from "../../../structures/linked-list/types"

export interface CycleRemovalPresetSpec {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  kind: LinkedListKind
  cycleEnabled: boolean
  cycleEntryIndex: number | null
}

export const CYCLE_REMOVAL_CLASSIC_VALUES = [10, 20, 30, 40, 50]

export const CYCLE_REMOVAL_SCENARIO_PRESETS: readonly CycleRemovalPresetSpec[] =
  [
    {
      id: "linked-list-cycle-lasso",
      label: "Lasso [10..50], entry 2 -> break N5.next",
      description:
        "Canonical 5-node lasso: detects N4, entry N3, breaks closing edge N5.next = null, restores tail = N5.",
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 2,
    },
    {
      id: "linked-list-cycle-head",
      label: "Head Loop [10, 20, 30, 40], entry 0",
      description:
        "Loop back to head N1; sets N4.next = null without losing any node.",
      values: [10, 20, 30, 40],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 0,
    },
    {
      id: "linked-list-cycle-self-loop",
      label: "Singleton Self-Loop [42], entry 0",
      description:
        "Single node referencing itself; sets N1.next = null leaving singleton linear list [42].",
      values: [42],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 0,
    },
    {
      id: "linked-list-cycle-linear",
      label: "Linear [10, 20, 30] (No Cycle)",
      description: "Valid linear input producing explicit no-cycle result with zero writes.",
      values: [10, 20, 30],
      kind: "singly",
      cycleEnabled: false,
      cycleEntryIndex: null,
    },
    {
      id: "linked-list-cycle-duplicates",
      label: "Duplicate Values [7, 7, 7], entry 1",
      description:
        "Breaks N3.next -> N2 while preserving all three distinct original node identities.",
      values: [7, 7, 7],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 1,
    },
    {
      id: "linked-list-circular",
      label: "Intentional Circular Singly [10..50] (Linearize)",
      description:
        "Valid circular singly list; explicitly linearizes into head -> ... -> tail -> null upon confirmation.",
      values: [10, 20, 30, 40, 50],
      kind: "circular-singly",
      cycleEnabled: true,
      cycleEntryIndex: 0,
    },
  ]

export function getCycleRemovalPreset(
  presetId?: InputPresetId | string,
): CycleRemovalPresetSpec | undefined {
  return CYCLE_REMOVAL_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
