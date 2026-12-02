import type { InputPresetId } from "../../../core/contracts"
import { generatePresetArray } from "../../../validation/input-validation"
import type { LinearSearchMode } from "./search-modes"

export interface LinearSearchPresetSpec {
  id: InputPresetId
  label: string
  description: string
  values: readonly number[]
  target: number
  recommendedMode: LinearSearchMode
}

export const LINEAR_SEARCH_CLASSIC_VALUES = [18, 7, 42, 23, 9, 31, 16] as const
export const LINEAR_SEARCH_CLASSIC_TARGET = 23

export const LINEAR_SEARCH_DUPLICATE_VALUES = [12, 5, 8, 5, 21, 5, 9] as const
export const LINEAR_SEARCH_DUPLICATE_TARGET = 5

export const LINEAR_SEARCH_PRESETS: readonly LinearSearchPresetSpec[] = [
  {
    id: "classic-unsorted",
    label: "Classic unsorted",
    description: "Guided unsorted array [18, 7, 42, 23, 9, 31, 16] locating target 23 at index 3.",
    values: LINEAR_SEARCH_CLASSIC_VALUES,
    target: LINEAR_SEARCH_CLASSIC_TARGET,
    recommendedMode: "first",
  },
  {
    id: "target-beginning",
    label: "Target at beginning",
    description: "Target 23 sits at index 0 — Θ(1) best-case first-occurrence lookup.",
    values: [23, 18, 7, 42, 9, 31, 16],
    target: 23,
    recommendedMode: "first",
  },
  {
    id: "target-middle",
    label: "Target in middle",
    description: "Target 23 positioned at index 3 (floor(n / 2)).",
    values: [14, 9, 31, 23, 8, 42, 5],
    target: 23,
    recommendedMode: "first",
  },
  {
    id: "target-end",
    label: "Target at end",
    description: "Target 23 located at final index 6, requiring n = 7 comparisons.",
    values: [18, 7, 42, 9, 31, 16, 23],
    target: 23,
    recommendedMode: "first",
  },
  {
    id: "target-absent",
    label: "Target absent",
    description: "Target 7 is missing from [4, 8, 12, 16, 20, 24] — scans all elements and returns -1.",
    values: [4, 8, 12, 16, 20, 24],
    target: 7,
    recommendedMode: "first",
  },
  {
    id: "multiple-occurrences",
    label: "Multiple occurrences",
    description: "Duplicate values [12, 5, 8, 5, 21, 5, 9] matching target 5 at indices 1, 3, and 5.",
    values: LINEAR_SEARCH_DUPLICATE_VALUES,
    target: LINEAR_SEARCH_DUPLICATE_TARGET,
    recommendedMode: "all",
  },
  {
    id: "negative-values",
    label: "Negative values",
    description: "Signed negative and zero integers [-4, 0, -7, 12, -19, 3] with target -7.",
    values: [-4, 0, -7, 12, -19, 3],
    target: -7,
    recommendedMode: "first",
  },
  {
    id: "all-equal",
    label: "All equal",
    description: "Every element matches target 5 — compares early-exit vs full-scan modes.",
    values: [5, 5, 5, 5, 5],
    target: 5,
    recommendedMode: "all",
  },
  {
    id: "already-sorted",
    label: "Already sorted",
    description: "Monotonic sorted sequence [3, 7, 11, 15, 19, 23, 27] with target 19.",
    values: [3, 7, 11, 15, 19, 23, 27],
    target: 19,
    recommendedMode: "first",
  },
  {
    id: "reverse-sorted",
    label: "Reverse sorted",
    description: "Descending sequence [27, 23, 19, 15, 11, 7, 3] locating target 15.",
    values: [27, 23, 19, 15, 11, 7, 3],
    target: 15,
    recommendedMode: "first",
  },
  {
    id: "empty-array",
    label: "Empty array",
    description: "Empty collection [] executing 0 element comparisons.",
    values: [],
    target: 5,
    recommendedMode: "first",
  },
  {
    id: "single-element",
    label: "Single element",
    description: "Singleton [42] matching target 42 in 1 comparison.",
    values: [42],
    target: 42,
    recommendedMode: "first",
  },
]

export function getLinearSearchPreset(
  presetId: InputPresetId,
  options?: { length?: number; seed?: number },
): { values: number[]; target: number; mode: LinearSearchMode } {
  const staticSpec = LINEAR_SEARCH_PRESETS.find((p) => p.id === presetId)
  if (staticSpec) {
    return {
      values: [...staticSpec.values],
      target: staticSpec.target,
      mode: staticSpec.recommendedMode,
    }
  }
  const len = Math.max(4, Math.min(24, options?.length ?? 8))
  const seed = options?.seed ?? 1337
  const values = generatePresetArray({
    preset: presetId,
    length: len,
    minValue: 2,
    maxValue: 50,
    seed,
  })
  const target =
    values.length > 0 ? values[Math.floor(values.length / 2)]! : 23
  return {
    values,
    target,
    mode: "first",
  }
}
