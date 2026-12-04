import type { InputPresetId } from "../../../core/contracts"
import type { HashCollisionStrategy } from "../../../structures/search/hash-search-state"

export const HASH_SEARCH_CLASSIC_VALUES = [24, 15, 7, 31, 42, 18, 9] as const
export const HASH_SEARCH_CLASSIC_TARGET = 31

export interface HashSearchScenarioPreset {
  id: InputPresetId
  label: string
  description: string
  values: number[]
  target: number
  strategy: HashCollisionStrategy
  capacity?: number
}

export const HASH_SEARCH_SCENARIO_PRESETS: readonly HashSearchScenarioPreset[] = [
  {
    id: "classic-hash",
    label: "Classic unsorted hash (m = 7)",
    description:
      "Unsorted keys [24, 15, 7, 31, 42, 18, 9] inserted into m = 7 buckets; target 31 hashes to bucket 3.",
    values: [...HASH_SEARCH_CLASSIC_VALUES],
    target: HASH_SEARCH_CLASSIC_TARGET,
    strategy: "separate-chaining",
    capacity: 7,
  },
  {
    id: "collision-cluster",
    label: "Collision cluster (mod 7)",
    description:
      "Keys [7, 14, 21, 28, 10, 17, 3] concentrate onto bucket 0 to demonstrate collision traversal for target 28.",
    values: [7, 14, 21, 28, 10, 17, 3],
    target: 28,
    strategy: "separate-chaining",
    capacity: 7,
  },
  {
    id: "high-load-factor",
    label: "High load factor (α > 1)",
    description:
      "10 entries mapped into 7 buckets demonstrating dense chain links (chaining) vs expanded linear probing.",
    values: [11, 22, 33, 4, 15, 26, 37, 8, 19, 30],
    target: 37,
    strategy: "separate-chaining",
    capacity: 7,
  },
  {
    id: "duplicate-keys",
    label: "Duplicate keys",
    description:
      "Repeated keys [12, 7, 19, 7, 25, 12] verifying earliest original index 1 is returned for target 7.",
    values: [12, 7, 19, 7, 25, 12],
    target: 7,
    strategy: "separate-chaining",
    capacity: 7,
  },
  {
    id: "negative-values",
    label: "Negative keys",
    description:
      "Non-negative remainder normalization ((k % m) + m) % m for signed keys [-14, -7, 0, 7, 10, 3].",
    values: [-14, -7, 0, 7, 10, 3],
    target: -7,
    strategy: "separate-chaining",
    capacity: 7,
  },
  {
    id: "target-absent",
    label: "Missing key in occupied bucket",
    description:
      "Target 35 shares bucket 0 with [7, 14, 21] so lookup must scan all chain entries before returning -1.",
    values: [7, 14, 21, 10, 17, 3],
    target: 35,
    strategy: "separate-chaining",
    capacity: 7,
  },
  {
    id: "all-equal",
    label: "All equal keys",
    description: "Every element equals 14; lookup immediately matches earliest source index 0.",
    values: [14, 14, 14, 14, 14],
    target: 14,
    strategy: "separate-chaining",
    capacity: 7,
  },
  {
    id: "single-element",
    label: "Single element",
    description: "One-element input [42] probing bucket 0 cleanly.",
    values: [42],
    target: 42,
    strategy: "separate-chaining",
    capacity: 7,
  },
  {
    id: "empty-array",
    label: "Empty array []",
    description: "Zero elements with empty buckets; lookup inspects one empty bucket and returns -1.",
    values: [],
    target: 10,
    strategy: "separate-chaining",
    capacity: 7,
  },
]

export function getHashSearchPreset(
  presetId: InputPresetId,
): HashSearchScenarioPreset | undefined {
  return HASH_SEARCH_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
