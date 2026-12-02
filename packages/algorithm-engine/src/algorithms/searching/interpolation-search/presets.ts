import type { InputPresetId } from "../../../core/contracts"
import type {
  InterpolationDistributionKind,
  InterpolationSearchMode,
} from "../../../structures/search/interpolation-search-state"
import { generateInterpolationDistribution } from "./distributions"

export const INTERPOLATION_SEARCH_CLASSIC_VALUES = [
  10, 20, 30, 40, 50, 60, 70, 80, 90, 100,
] as const

export const INTERPOLATION_SEARCH_CLASSIC_TARGET = 70

export interface InterpolationSearchScenarioPreset {
  id: string
  presetId: InputPresetId
  distribution: InterpolationDistributionKind
  label: string
  description: string
  values: number[]
  target: number
  mode: InterpolationSearchMode
}

export const INTERPOLATION_SEARCH_SCENARIO_PRESETS: readonly InterpolationSearchScenarioPreset[] =
  [
    {
      id: "uniform-arithmetic",
      presetId: "uniform-arithmetic",
      distribution: "uniform-arithmetic",
      label: "Uniform arithmetic progression",
      description:
        "Fixture A: [10..100], target 70 resolves at index 6 on probe 1.",
      values: [...INTERPOLATION_SEARCH_CLASSIC_VALUES],
      target: INTERPOLATION_SEARCH_CLASSIC_TARGET,
      mode: "any-match",
    },
    {
      id: "seeded-uniform",
      presetId: "seeded-uniform",
      distribution: "seeded-uniform",
      label: "Seeded approximately uniform",
      description:
        "Deterministic seeded near-linear sequence illustrating 2–3 probes.",
      values: generateInterpolationDistribution("seeded-uniform", {
        size: 12,
        seed: 1337,
      }),
      target: 71,
      mode: "any-match",
    },
    {
      id: "skewed-tail",
      presetId: "skewed-tail",
      distribution: "skewed-tail",
      label: "Strongly skewed (O(n) degradation)",
      description:
        "Fixture B: [1,2,3,4,5,6,7,8,9,1000], target 9 degrades to 9 linear probes.",
      values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 1000],
      target: 9,
      mode: "any-match",
    },
    {
      id: "quadratic-growth",
      presetId: "quadratic-growth",
      distribution: "quadratic-growth",
      label: "Quadratic growth",
      description:
        "Non-linear spacing a[i] = 2 + 4*i^2 shifting secant estimates away from actual values.",
      values: generateInterpolationDistribution("quadratic-growth", {
        size: 10,
        start: 2,
        scale: 4,
      }),
      target: 146,
      mode: "any-match",
    },
    {
      id: "exponential-growth",
      presetId: "exponential-growth",
      distribution: "exponential-growth",
      label: "Exponential growth",
      description:
        "Bounded exponential gaps a[i] = 1 + 2*(2^i - 1) causing repeated under-estimation.",
      values: generateInterpolationDistribution("exponential-growth", {
        size: 10,
        start: 1,
        scale: 2,
        base: 2,
      }),
      target: 255,
      mode: "any-match",
    },
    {
      id: "clustered-values",
      presetId: "clustered-values",
      distribution: "clustered-values",
      label: "Clustered values",
      description:
        "Tightly grouped sub-clusters separated by wider value jumps.",
      values: generateInterpolationDistribution("clustered-values", {
        size: 12,
        seed: 20204,
      }),
      target: 418,
      mode: "any-match",
    },
    {
      id: "large-gaps",
      presetId: "large-gaps",
      distribution: "large-gaps",
      label: "Large gaps",
      description: "Discontinuous numeric leaps across ranges.",
      values: generateInterpolationDistribution("large-gaps", { size: 10 }),
      target: 1406,
      mode: "any-match",
    },
    {
      id: "duplicate-heavy",
      presetId: "duplicate-heavy",
      distribution: "duplicate-heavy",
      label: "Duplicate-heavy values (First Occurrence)",
      description:
        "Fixture F: [1,2,4,4,4,4,7,9], target 4 returns earliest index 2 in first-occurrence mode.",
      values: [1, 2, 4, 4, 4, 4, 7, 9],
      target: 4,
      mode: "first-occurrence",
    },
    {
      id: "all-equal",
      presetId: "all-equal",
      distribution: "all-equal",
      label: "All equal (Division-by-zero protection)",
      description:
        "Fixture C: [7,7,7,7], target 7 resolves immediately via equal-boundary check without dividing.",
      values: [7, 7, 7, 7],
      target: 7,
      mode: "any-match",
    },
    {
      id: "negative-values",
      presetId: "negative-values",
      distribution: "negative-values",
      label: "Negative values",
      description:
        "Fixture G: [-30,-20,-10,0,10,20,30], target -10 found at index 2 on probe 1.",
      values: [-30, -20, -10, 0, 10, 20, 30],
      target: -10,
      mode: "any-match",
    },
    {
      id: "target-below-min",
      presetId: "target-below-min",
      distribution: "target-below-min",
      label: "Target below minimum",
      description:
        "Fixture E: [10,20,30,40], target 5 exits cleanly on lower-bound check.",
      values: [10, 20, 30, 40],
      target: 5,
      mode: "any-match",
    },
    {
      id: "target-above-max",
      presetId: "target-above-max",
      distribution: "target-above-max",
      label: "Target above maximum",
      description:
        "Sorted progression [10,20,30,40], target 50 exits cleanly on upper-bound check.",
      values: [10, 20, 30, 40],
      target: 50,
      mode: "any-match",
    },
    {
      id: "target-absent-between",
      presetId: "target-absent-between",
      distribution: "target-absent-between",
      label: "Target absent between values",
      description:
        "Fixture H: [10,20,30,40,50], target 35 exits after range shrinks past gap.",
      values: [10, 20, 30, 40, 50],
      target: 35,
      mode: "any-match",
    },
    {
      id: "single-element",
      presetId: "single-element",
      distribution: "single-element",
      label: "Single element",
      description:
        "Fixture I: [42], target 42 returns index 0 via equal-boundary shortcut.",
      values: [42],
      target: 42,
      mode: "any-match",
    },
    {
      id: "empty-array",
      presetId: "empty-array",
      distribution: "empty-array",
      label: "Empty array",
      description: "Fixture J: [], target 42 safely returns -1 in 0 reads.",
      values: [],
      target: 42,
      mode: "any-match",
    },
  ]

export function getInterpolationSearchPreset(
  id: string,
): InterpolationSearchScenarioPreset {
  return (
    INTERPOLATION_SEARCH_SCENARIO_PRESETS.find(
      (item) => item.id === id || item.presetId === id,
    ) ?? INTERPOLATION_SEARCH_SCENARIO_PRESETS[0]!
  )
}
