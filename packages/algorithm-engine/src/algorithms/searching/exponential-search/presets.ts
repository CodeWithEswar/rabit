import type { InputPresetId } from "../../../core/contracts"
import type { ExponentialSearchMode } from "../../../structures/search/exponential-search-state"

export const EXPONENTIAL_SEARCH_CLASSIC_VALUES = [
  10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
] as const

export const EXPONENTIAL_SEARCH_CLASSIC_TARGET = 70

export interface ExponentialSearchScenarioPreset {
  id: string
  presetId: InputPresetId
  label: string
  description: string
  values: number[]
  target: number
  mode: ExponentialSearchMode
}

export const EXPONENTIAL_SEARCH_SCENARIO_PRESETS: readonly ExponentialSearchScenarioPreset[] =
  [
    {
      id: "ascending",
      presetId: "ascending",
      label: "Ascending [10..100] (target 70)",
      description:
        "Fixture A: expands 1 -> 2 -> 4 -> 8, locks candidate [5, 8], resolves index 6.",
      values: [...EXPONENTIAL_SEARCH_CLASSIC_VALUES],
      target: 70,
      mode: "any-match",
    },
    {
      id: "target-beginning",
      presetId: "target-beginning",
      label: "Target at first index [0]",
      description:
        "Fixture B: [10,20,30,40] with target 10 resolves at index 0 via initial probe alone.",
      values: [10, 20, 30, 40],
      target: 10,
      mode: "any-match",
    },
    {
      id: "target-near-beginning",
      presetId: "target-near-beginning",
      label: "Target near beginning [2]",
      description:
        "Illustrates O(log(p + 2)) advantage when target sits early inside a longer sorted array.",
      values: Array.from({ length: 16 }, (_, i) => (i + 1) * 10),
      target: 30,
      mode: "any-match",
    },
    {
      id: "target-at-bound",
      presetId: "target-at-bound",
      label: "Target at expansion boundary (index 4)",
      description:
        "Expansion probes a[4] = 50 >= 50 and stops cleanly on the exact power-of-two index.",
      values: [...EXPONENTIAL_SEARCH_CLASSIC_VALUES],
      target: 50,
      mode: "any-match",
    },
    {
      id: "target-between-bounds",
      presetId: "target-between-bounds",
      label: "Target between bounds (interval [5, 8])",
      description:
        "Expands past index 4 and halts at index 8 before binary searching [5, 8].",
      values: [...EXPONENTIAL_SEARCH_CLASSIC_VALUES],
      target: 60,
      mode: "any-match",
    },
    {
      id: "target-middle",
      presetId: "target-middle",
      label: "Target near middle",
      description: "Sorted 12-element progression locating middle value 70.",
      values: Array.from({ length: 12 }, (_, i) => (i + 1) * 10),
      target: 70,
      mode: "any-match",
    },
    {
      id: "target-end",
      presetId: "target-end",
      label: "Target near end (out-of-bounds stop)",
      description:
        "Fixture C: [10..100], target 100 hits stopping bound 16 >= n and clamps candidate [9, 9].",
      values: [...EXPONENTIAL_SEARCH_CLASSIC_VALUES],
      target: 100,
      mode: "any-match",
    },
    {
      id: "duplicate-heavy",
      presetId: "duplicate-heavy",
      label: "Duplicate expansion & binary narrowing",
      description:
        "Fixture E: [1,2,3,4,7,7,7,7,7,9], target 7 resolves earliest index 4 in first-occurrence mode.",
      values: [1, 2, 3, 4, 7, 7, 7, 7, 7, 9],
      target: 7,
      mode: "first-occurrence",
    },
    {
      id: "target-below-min",
      presetId: "target-below-min",
      label: "Target below minimum",
      description:
        "Fixture F: [10,20,30,40], target 5 terminates cleanly after a[0] > target.",
      values: [10, 20, 30, 40],
      target: 5,
      mode: "any-match",
    },
    {
      id: "target-above-max",
      presetId: "target-above-max",
      label: "Target above maximum (empty interval)",
      description:
        "Fixture J: [10,20,30,40,50], target 100 yields empty candidate [5, 4] -> -1 with 0 binary probes.",
      values: [10, 20, 30, 40, 50],
      target: 100,
      mode: "any-match",
    },
    {
      id: "target-absent-between",
      presetId: "target-absent-between",
      label: "Missing target between elements",
      description:
        "Fixture G: [10,20,30,40,50], target 35 checks candidate [3, 4] and returns -1.",
      values: [10, 20, 30, 40, 50],
      target: 35,
      mode: "any-match",
    },
    {
      id: "all-equal",
      presetId: "all-equal",
      label: "All equal [7, 7, 7, 7]",
      description: "Constant sorted input matches index 0 on initial check.",
      values: [7, 7, 7, 7],
      target: 7,
      mode: "any-match",
    },
    {
      id: "negative-values",
      presetId: "negative-values",
      label: "Negative integers",
      description: "Signed sorted values [-30,-20,-10,0,10,20,30], target -10.",
      values: [-30, -20, -10, 0, 10, 20, 30],
      target: -10,
      mode: "any-match",
    },
    {
      id: "single-element",
      presetId: "single-element",
      label: "Single element",
      description: "Fixture H: [42], target 42 resolves in 1 initial read.",
      values: [42],
      target: 42,
      mode: "any-match",
    },
    {
      id: "empty-array",
      presetId: "empty-array",
      label: "Empty array",
      description: "Fixture I: [], target 42 returns -1 with 0 reads.",
      values: [],
      target: 42,
      mode: "any-match",
    },
  ]

export function getExponentialSearchPreset(
  id: string,
): ExponentialSearchScenarioPreset {
  return (
    EXPONENTIAL_SEARCH_SCENARIO_PRESETS.find(
      (item) => item.id === id || item.presetId === id,
    ) ?? EXPONENTIAL_SEARCH_SCENARIO_PRESETS[0]!
  )
}
