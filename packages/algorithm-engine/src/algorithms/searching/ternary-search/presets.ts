import type { InputPresetId } from "../../../core/contracts"
import type { TernarySearchMode } from "../../../structures/search/ternary-search-state"

export const TERNARY_SEARCH_CLASSIC_VALUES = [
  10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
] as const

export const TERNARY_SEARCH_CLASSIC_TARGET = 80

export interface TernarySearchScenarioPreset {
  id: string
  presetId: InputPresetId
  label: string
  description: string
  values: number[]
  target: number
  mode: TernarySearchMode
}

export const TERNARY_SEARCH_SCENARIO_PRESETS: readonly TernarySearchScenarioPreset[] =
  [
    {
      id: "ascending",
      presetId: "ascending",
      label: "Right partition · [10..100] (target 80)",
      description:
        "Fixture A: mid1=3 (40), mid2=6 (70), selects right [7..9], then matches mid1=7 in 2 iterations, 3 reads, 5 comparisons.",
      values: [...TERNARY_SEARCH_CLASSIC_VALUES],
      target: 80,
      mode: "any-match",
    },
    {
      id: "target-first-midpoint",
      presetId: "target-at-bound",
      label: "First midpoint match (target 40)",
      description:
        "Fixture B: mid1=3 (40) matches immediately in 1 iteration, 1 read, 1 comparison.",
      values: [...TERNARY_SEARCH_CLASSIC_VALUES],
      target: 40,
      mode: "any-match",
    },
    {
      id: "target-second-midpoint",
      presetId: "target-at-endpoint",
      label: "Second midpoint match (target 70)",
      description:
        "Fixture C: mid1=3 fails, mid2=6 (70) matches in 1 iteration, 2 reads, 2 comparisons.",
      values: [...TERNARY_SEARCH_CLASSIC_VALUES],
      target: 70,
      mode: "any-match",
    },
    {
      id: "target-middle-partition",
      presetId: "target-middle",
      label: "Middle partition · [10..100] (target 50)",
      description:
        "Fixture D: excludes both outer intervals and midpoints -> middle [4..5] -> matches mid1=4 in 2 iterations, 3 reads, 5 comparisons.",
      values: [...TERNARY_SEARCH_CLASSIC_VALUES],
      target: 50,
      mode: "any-match",
    },
    {
      id: "target-left-partition",
      presetId: "target-beginning",
      label: "Left partition · [10..100] (target 10)",
      description:
        "Fixture E: target < 40 jumps left to [0..2], then matches mid1=0 in 2 iterations, 3 reads, 4 comparisons.",
      values: [...TERNARY_SEARCH_CLASSIC_VALUES],
      target: 10,
      mode: "any-match",
    },
    {
      id: "first-occurrence",
      presetId: "duplicate-heavy",
      label: "Duplicate run (first-occurrence)",
      description:
        "Fixture F: [1, 2, 4, 4, 4, 4, 7, 9] with target 4 resolves earliest index 2 without linear scanning.",
      values: [1, 2, 4, 4, 4, 4, 7, 9],
      target: 4,
      mode: "first-occurrence",
    },
    {
      id: "all-equal",
      presetId: "all-equal",
      label: "All-equal [7,7,7,7,7,7] (first-occurrence)",
      description:
        "Fixture G: confirms index 0 via repeated midpoint-leftward continuation.",
      values: [7, 7, 7, 7, 7, 7],
      target: 7,
      mode: "first-occurrence",
    },
    {
      id: "singleton-match",
      presetId: "single-element",
      label: "Singleton match [42] -> 42",
      description:
        "Fixture H: coinciding mid1 === mid2 === 0 reads 42 once and matches at index 0.",
      values: [42],
      target: 42,
      mode: "any-match",
    },
    {
      id: "empty-array",
      presetId: "empty-array",
      label: "Empty array [] -> -1",
      description:
        "Fixture J: returns -1 with 0 iterations, 0 reads, and 0 comparisons.",
      values: [],
      target: 42,
      mode: "any-match",
    },
    {
      id: "missing-target",
      presetId: "target-absent-between",
      label: "Missing target [10..50], target 35",
      description:
        "Fixture K: narrows past coinciding miss cleanly without false positives -> -1.",
      values: [10, 20, 30, 40, 50],
      target: 35,
      mode: "any-match",
    },
    {
      id: "negative-values",
      presetId: "negative-values",
      label: "Negative integers [-30..20], target -10",
      description:
        "Fixture L: supports negative integers identically to positive arrays -> index 2.",
      values: [-30, -20, -10, 0, 10, 20],
      target: -10,
      mode: "any-match",
    },
  ] as const

export function suggestTernarySearchTargetForPreset(
  presetId: InputPresetId,
  values: number[],
): number {
  if (values.length === 0) return 42
  switch (presetId) {
    case "ascending":
      return values.includes(80)
        ? 80
        : values[Math.floor((values.length * 2) / 3)]!
    case "target-at-bound":
      return values[Math.floor((values.length - 1) / 3)]!
    case "target-at-endpoint":
      return values[values.length - 1 - Math.floor((values.length - 1) / 3)]!
    case "target-beginning":
      return values[0]!
    case "target-near-beginning":
      return values[Math.min(values.length - 1, 1)]!
    case "target-middle":
      return values[Math.floor((values.length - 1) / 2)]!
    case "target-end":
      return values[values.length - 1]!
    case "target-below-min":
      return values[0]! - 10
    case "target-above-max":
      return values[values.length - 1]! + 10
    case "target-absent":
    case "target-absent-between":
      return (
        values[Math.floor(values.length / 2)]! + (values.length > 1 ? 1 : 8)
      )
    case "target-between-bounds":
      return values[Math.min(values.length - 1, 1)]!
    case "duplicate-heavy":
    case "all-equal":
      return values[Math.floor(values.length / 2)]!
    case "negative-values":
      return values.includes(-10) ? -10 : values[Math.floor(values.length / 2)]!
    default:
      return values[Math.floor((values.length * 2) / 3)] ?? values[0]!
  }
}
