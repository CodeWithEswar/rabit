import type { InputPresetId } from "../../../core/contracts"
import type { JumpStrategy } from "../../../structures/search/jump-search-state"

export const JUMP_SEARCH_CLASSIC_VALUES = [
  2, 5, 8, 12, 19, 24, 31, 37, 42, 48, 53, 59, 64, 72, 81, 90,
] as const

export const JUMP_SEARCH_CLASSIC_TARGET = 31

export interface JumpSearchScenarioPreset {
  id: string
  presetId: InputPresetId
  label: string
  description: string
  values: number[]
  target: number
  strategy: JumpStrategy
  customJumpSize?: number
}

export const JUMP_SEARCH_SCENARIO_PRESETS: readonly JumpSearchScenarioPreset[] = [
  {
    id: "classic",
    presetId: "classic-jump",
    label: "Classic sorted (n=16, step=4)",
    description: "Fixture A: [2..90], target 31 located in block [4, 8) at index 6.",
    values: [...JUMP_SEARCH_CLASSIC_VALUES],
    target: 31,
    strategy: "automatic",
  },
  {
    id: "beginning",
    presetId: "target-beginning",
    label: "Target at beginning",
    description: "Fixture B: [1..9], target 1 at index 0 (1 endpoint + 1 scan probe).",
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    target: 1,
    strategy: "automatic",
  },
  {
    id: "final-index",
    presetId: "target-end",
    label: "Target at final index",
    description: "Fixture C: [1..9], target 9 at index 8.",
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    target: 9,
    strategy: "automatic",
  },
  {
    id: "above-max",
    presetId: "target-above-max",
    label: "Target above maximum",
    description: "Fixture D: [1..9], target 10 eliminates all 3 blocks without scanning.",
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    target: 10,
    strategy: "automatic",
  },
  {
    id: "below-min",
    presetId: "target-below-min",
    label: "Target below minimum",
    description: "Fixture E: [1..9], target 0 terminates early on a[0] > target.",
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    target: 0,
    strategy: "automatic",
  },
  {
    id: "duplicates",
    presetId: "duplicates-across-blocks",
    label: "Duplicates across blocks",
    description: "Fixture F: [1, 2, 4, 4, 4, 4, 7, 9], step 3, target 4 returns first occurrence 2.",
    values: [1, 2, 4, 4, 4, 4, 7, 9],
    target: 4,
    strategy: "custom",
    customJumpSize: 3,
  },
  {
    id: "partial-final",
    presetId: "partial-final-block",
    label: "Partial final block [9, 10)",
    description: "Fixture G: [1..10], custom step 3, target 10 resolved inside truncated final block.",
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    target: 10,
    strategy: "custom",
    customJumpSize: 3,
  },
  {
    id: "missing-in-block",
    presetId: "target-absent-between",
    label: "Missing inside candidate block",
    description: "Fixture I: [2, 4, 6, 8, 10, 12, 14, 16, 18], target 9 stops early at 10 > 9.",
    values: [2, 4, 6, 8, 10, 12, 14, 16, 18],
    target: 9,
    strategy: "automatic",
  },
  {
    id: "at-endpoint",
    presetId: "target-at-endpoint",
    label: "Target at block endpoint",
    description: "Target 12 at endpoint index 3 demonstrating strict < keeps block 0 selected.",
    values: [...JUMP_SEARCH_CLASSIC_VALUES],
    target: 12,
    strategy: "automatic",
  },
  {
    id: "negative",
    presetId: "negative-values",
    label: "Negative integers",
    description: "Signed sorted values [-24, -15, -7, -3, 0, 4, 11, 18, 25], target -3.",
    values: [-24, -15, -7, -3, 0, 4, 11, 18, 25],
    target: -3,
    strategy: "automatic",
  },
  {
    id: "target-middle",
    presetId: "target-middle",
    label: "Target in middle",
    description: "Sorted sequence [4, 9, 15, 22, 29, 36, 44, 52, 60] locating midpoint 29.",
    values: [4, 9, 15, 22, 29, 36, 44, 52, 60],
    target: 29,
    strategy: "automatic",
  },
  {
    id: "multiple-occurrences",
    presetId: "multiple-occurrences",
    label: "Multiple occurrences",
    description: "Sorted duplicate block [2, 5, 5, 5, 8, 12, 16, 20] verifying first-occurrence return.",
    values: [2, 5, 5, 5, 8, 12, 16, 20],
    target: 5,
    strategy: "automatic",
  },
  {
    id: "all-equal",
    presetId: "all-equal",
    label: "All equal elements",
    description: "Uniform [7, 7, 7, 7, 7, 7, 7, 7] stopping immediately at index 0.",
    values: [7, 7, 7, 7, 7, 7, 7, 7],
    target: 7,
    strategy: "automatic",
  },
  {
    id: "empty-array",
    presetId: "empty-array",
    label: "Empty array []",
    description: "Empty input immediately returning -1.",
    values: [],
    target: 10,
    strategy: "automatic",
  },
  {
    id: "single-element",
    presetId: "single-element",
    label: "Single element",
    description: "Singleton [42] matching at index 0.",
    values: [42],
    target: 42,
    strategy: "automatic",
  },
  {
    id: "sorted-random",
    presetId: "sorted-random",
    label: "Sorted sample",
    description: "Sorted array [3, 11, 19, 24, 30, 38, 45, 51, 63] targeting 38.",
    values: [3, 11, 19, 24, 30, 38, 45, 51, 63],
    target: 38,
    strategy: "automatic",
  },
]

export function getJumpSearchPreset(
  presetId: InputPresetId,
): JumpSearchScenarioPreset | undefined {
  return JUMP_SEARCH_SCENARIO_PRESETS.find((p) => p.presetId === presetId)
}
