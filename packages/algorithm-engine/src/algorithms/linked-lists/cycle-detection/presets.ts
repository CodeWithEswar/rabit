import type { InputPresetId } from "../../../core/contracts"
import type {
  CycleDetectionAnalysisMode,
  CycleDetectionStrategy,
  LinkedListKind,
} from "../../../structures/linked-list/types"

export interface CycleDetectionPresetSpec {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  kind: LinkedListKind
  cycleEnabled: boolean
  cycleEntryIndex: number | null
  strategy: CycleDetectionStrategy
  analysisMode: CycleDetectionAnalysisMode
}

export const CYCLE_DETECTION_CLASSIC_VALUES = [10, 20, 30, 40, 50]

export const CYCLE_DETECTION_SCENARIO_PRESETS: readonly CycleDetectionPresetSpec[] =
  [
    {
      id: "linked-list-cycle-lasso",
      label: "Lasso [10..50], entry 2 (μ=2, λ=3)",
      description:
        "Canonical 5-node lasso: meets at N4 (t=3), entry N3, prefix μ=2, length λ=3, 16 reads.",
      values: [10, 20, 30, 40, 50],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 2,
      strategy: "floyd",
      analysisMode: "complete",
    },
    {
      id: "linked-list-cycle-head",
      label: "Head Loop [10, 20, 30, 40], entry 0",
      description: "Full-list loop starting at head N1 (μ=0, λ=4, t=4, 16 reads).",
      values: [10, 20, 30, 40],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 0,
      strategy: "floyd",
      analysisMode: "complete",
    },
    {
      id: "linked-list-cycle-self-loop",
      label: "Singleton Self-Loop [42], entry 0",
      description: "Single node pointing to itself (μ=0, λ=1, t=1, 4 reads).",
      values: [42],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 0,
      strategy: "floyd",
      analysisMode: "complete",
    },
    {
      id: "linked-list-cycle-linear",
      label: "Linear Acyclic [10, 20, 30, 40]",
      description: "Acyclic list terminating cleanly at null (hasCycle=false, 6 reads).",
      values: [10, 20, 30, 40],
      kind: "singly",
      cycleEnabled: false,
      cycleEntryIndex: null,
      strategy: "floyd",
      analysisMode: "complete",
    },
    {
      id: "linked-list-cycle-long-prefix",
      label: "Long Prefix [1..6], entry 5 (μ=5, λ=1)",
      description: "Long 5-node prefix closing on final self-loop (t=5, 26 reads).",
      values: [1, 2, 3, 4, 5, 6],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 5,
      strategy: "floyd",
      analysisMode: "complete",
    },
    {
      id: "linked-list-cycle-short-prefix",
      label: "Short Prefix [5, 10, 15, 20, 25, 30], entry 1",
      description: "Short μ=1 prefix into a 5-node cycle.",
      values: [5, 10, 15, 20, 25, 30],
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: 1,
      strategy: "floyd",
      analysisMode: "complete",
    },
    {
      id: "linked-list-cycle-duplicates",
      label: "Duplicate Values [7, 7, 7, 7] (Linear vs Identity)",
      description:
        "All node values identical — proves cycle detection compares NodeId identity, never value.",
      values: [7, 7, 7, 7],
      kind: "singly",
      cycleEnabled: false,
      cycleEntryIndex: null,
      strategy: "floyd",
      analysisMode: "complete",
    },
    {
      id: "linked-list-circular",
      label: "Intentional Circular Singly [10..50]",
      description: "Valid intentional circular topology (μ=0, λ=5).",
      values: [10, 20, 30, 40, 50],
      kind: "circular-singly",
      cycleEnabled: true,
      cycleEntryIndex: 0,
      strategy: "floyd",
      analysisMode: "complete",
    },
  ]

export function getCycleDetectionPreset(
  presetId?: InputPresetId | string,
): CycleDetectionPresetSpec | undefined {
  return CYCLE_DETECTION_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
