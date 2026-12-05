import type { InputPresetId } from "../../../core/contracts"
import type { MergeStrategy } from "../../../structures/linked-list/types"

export interface MergeSortedPresetSpec {
  id: InputPresetId
  label: string
  description: string
  valuesA: number[]
  valuesB: number[]
  strategy: MergeStrategy
}

export const MERGE_SORTED_CLASSIC_A = [1, 3, 5, 7]
export const MERGE_SORTED_CLASSIC_B = [2, 4, 6, 8]

export const MERGE_SORTED_SCENARIO_PRESETS: readonly MergeSortedPresetSpec[] = [
  {
    id: "linked-list-merge-classic",
    label: "Interleaved A [1,3,5,7] + B [2,4,6,8]",
    description: "Interleaved nondecreasing chains merging via alternating selections.",
    valuesA: [1, 3, 5, 7],
    valuesB: [2, 4, 6, 8],
    strategy: "iterative",
  },
  {
    id: "linked-list-merge-equal",
    label: "Stable Equal Ties A [1,3,3,5] + B [1,3,4]",
    description: "Equal values verify List A precedes List B cleanly (a.value <= b.value).",
    valuesA: [1, 3, 3, 5],
    valuesB: [1, 3, 4],
    strategy: "iterative",
  },
  {
    id: "linked-list-merge-disjoint-ranges",
    label: "Prefix Append A [1,2,3] + B [10,20,30]",
    description: "Minimum comparisons: all of A drains before suffix B attaches once.",
    valuesA: [1, 2, 3],
    valuesB: [10, 20, 30],
    strategy: "iterative",
  },
  {
    id: "linked-list-merge-empty-left",
    label: "Empty Left A [] + B [2,4,6]",
    description: "Zero comparisons when List A is empty; B becomes the output chain.",
    valuesA: [],
    valuesB: [2, 4, 6],
    strategy: "iterative",
  },
  {
    id: "linked-list-merge-both-empty",
    label: "Both Empty A [] + B []",
    description: "Empty merge yields null head, null tail, size 0.",
    valuesA: [],
    valuesB: [],
    strategy: "iterative",
  },
  {
    id: "linked-list-merge-signed",
    label: "Signed Negatives A [-8,-3,0] + B [-5,-1,4]",
    description: "Negative integers, zero boundary, and ascending comparison symmetry.",
    valuesA: [-8, -3, 0],
    valuesB: [-5, -1, 4],
    strategy: "iterative",
  },
]

export function getMergeSortedPreset(
  presetId?: InputPresetId | string,
): MergeSortedPresetSpec | undefined {
  return MERGE_SORTED_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
