import type { InputPresetId } from "../../../core/contracts"
import { generatePresetArray } from "../../../validation/input-validation"
import type { BinarySearchMode } from "./search-modes"

export interface BinarySearchPresetSpec {
  id: InputPresetId
  label: string
  description: string
  values: readonly number[]
  target: number
  recommendedMode: BinarySearchMode
}

export const BINARY_SEARCH_CLASSIC_VALUES = [
  3, 8, 12, 19, 24, 31, 37, 42, 56, 68,
] as const
export const BINARY_SEARCH_CLASSIC_TARGET = 37

export const BINARY_SEARCH_DUPLICATE_VALUES = [
  2, 4, 4, 4, 7, 9, 12,
] as const
export const BINARY_SEARCH_DUPLICATE_TARGET = 4

export const BINARY_SEARCH_PRESETS: readonly BinarySearchPresetSpec[] = [
  {
    id: "classic-sorted",
    label: "Classic sorted array",
    description:
      "Canonical fixture [3, 8, 12, 19, 24, 31, 37, 42, 56, 68] searching target 37 -> index 6 in 4 probes.",
    values: BINARY_SEARCH_CLASSIC_VALUES,
    target: BINARY_SEARCH_CLASSIC_TARGET,
    recommendedMode: "standard",
  },
  {
    id: "target-beginning",
    label: "Target at beginning",
    description:
      "Target 3 at index 0 requiring repeated left-half elimination.",
    values: [3, 8, 12, 19, 24, 31, 37, 42, 56, 68],
    target: 3,
    recommendedMode: "standard",
  },
  {
    id: "target-middle",
    label: "Target at initial midpoint",
    description:
      "Target 24 sits directly at initial midpoint index 4 -> O(1) best case in 1 probe.",
    values: [3, 8, 12, 19, 24, 31, 37, 42, 56, 68],
    target: 24,
    recommendedMode: "standard",
  },
  {
    id: "target-end",
    label: "Target at end",
    description:
      "Target 68 located at final index 9 after repeated right-half shifts.",
    values: [3, 8, 12, 19, 24, 31, 37, 42, 56, 68],
    target: 68,
    recommendedMode: "standard",
  },
  {
    id: "target-absent-between",
    label: "Absent (between elements)",
    description:
      "Target 5 absent inside [2, 4, 4, 4, 7, 9, 12] — standard returns -1 while lower/upper bound converge at 4.",
    values: BINARY_SEARCH_DUPLICATE_VALUES,
    target: 5,
    recommendedMode: "lower-bound",
  },
  {
    id: "target-below-min",
    label: "Target below minimum",
    description:
      "Target 1 strictly below minimum value [3] -> lower/upper bound insertion index 0.",
    values: [3, 8, 12, 19, 24, 31, 37],
    target: 1,
    recommendedMode: "lower-bound",
  },
  {
    id: "target-above-max",
    label: "Target above maximum",
    description:
      "Target 20 strictly above maximum element 12 -> insertion index equals array.length (3).",
    values: [3, 7, 12],
    target: 20,
    recommendedMode: "lower-bound",
  },
  {
    id: "multiple-occurrences",
    label: "Multiple occurrences",
    description:
      "Duplicate run [2, 4, 4, 4, 7, 9, 12] with target 4 contrasting standard, first (1), last (3), all ([1,2,3]), and bounds (1..4).",
    values: BINARY_SEARCH_DUPLICATE_VALUES,
    target: BINARY_SEARCH_DUPLICATE_TARGET,
    recommendedMode: "first",
  },
  {
    id: "all-equal",
    label: "All equal",
    description:
      "Uniform [5, 5, 5, 5, 5] showing first=0, last=4, lower-bound=0, upper-bound=5.",
    values: [5, 5, 5, 5, 5],
    target: 5,
    recommendedMode: "all",
  },
  {
    id: "negative-values",
    label: "Negative values",
    description:
      "Signed sorted array [-10, -4, 0, 3, 8] locating target -4 at index 1.",
    values: [-10, -4, 0, 3, 8],
    target: -4,
    recommendedMode: "standard",
  },
  {
    id: "empty-array",
    label: "Empty array []",
    description:
      "Zero-element sequence performing 0 probes and returning -1, [], or insertion position 0.",
    values: [],
    target: 10,
    recommendedMode: "standard",
  },
  {
    id: "single-element",
    label: "Single element",
    description:
      "Singleton [42] resolving immediately in 1 midpoint probe.",
    values: [42],
    target: 42,
    recommendedMode: "standard",
  },
  {
    id: "sorted-random",
    label: "Seeded sorted random",
    description:
      "Reproducible seeded sorted array for testing custom sizes and targets.",
    values: [4, 11, 15, 22, 29, 34, 48, 53],
    target: 29,
    recommendedMode: "standard",
  },
]

export function getBinarySearchPreset(
  presetId: InputPresetId,
  options?: { length?: number; seed?: number },
): { values: number[]; target: number; mode: BinarySearchMode } {
  if (presetId === "sorted-random" && (options?.length || options?.seed)) {
    const len = Math.max(4, Math.min(24, options?.length ?? 10))
    const seed = options?.seed ?? 1337
    const generated = generatePresetArray({
      preset: "sorted-random",
      length: len,
      minValue: 2,
      maxValue: 95,
      seed,
    })
    return {
      values: generated,
      target:
        generated.length > 0
          ? generated[Math.floor((generated.length * 2) / 3)]!
          : 37,
      mode: "standard",
    }
  }
  const spec = BINARY_SEARCH_PRESETS.find((p) => p.id === presetId)
  if (spec) {
    return {
      values: [...spec.values],
      target: spec.target,
      mode: spec.recommendedMode,
    }
  }
  const generated = generatePresetArray({
    preset: presetId,
    length: Math.max(4, Math.min(24, options?.length ?? 10)),
    minValue: 2,
    maxValue: 95,
    seed: options?.seed ?? 1337,
  }).sort((a, b) => a - b)
  return {
    values: generated,
    target: generated.length > 0 ? generated[Math.floor(generated.length / 2)]! : 37,
    mode: "standard",
  }
}
