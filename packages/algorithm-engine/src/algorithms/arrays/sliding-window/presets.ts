import type { InputPresetId } from "../../../core/contracts"
import type { SlidingWindowInput } from "./schema"

export const SLIDING_WINDOW_CLASSIC_VALUES = [2, 1, 5, 1, 3, 2] as const
export const SLIDING_WINDOW_CLASSIC_K = 3

export interface SlidingWindowPresetSpec {
  id: InputPresetId
  label: string
  description: string
  input: Partial<SlidingWindowInput>
}

export const SLIDING_WINDOW_PRESET_SPECS: readonly SlidingWindowPresetSpec[] = [
  {
    id: "sw-fixed-classic",
    label: "Max Sum ([2,1,5,1,3,2], K=3)",
    description: "Classic fixed-window rolling sum achieving max 9 at [2, 5).",
    input: {
      mode: "maximum-fixed-sum",
      values: [2, 1, 5, 1, 3, 2],
      windowSize: 3,
    },
  },
  {
    id: "sw-fixed-negative",
    label: "Negative Fixed Sum ([-8,-3,-6,-2,-5], K=2)",
    description: "All-negative window sums proving bestSum initializes to initial window, not 0.",
    input: {
      mode: "maximum-fixed-sum",
      values: [-8, -3, -6, -2, -5],
      windowSize: 2,
    },
  },
  {
    id: "sw-min-fixed",
    label: "Minimum Fixed Sum ([2,1,5,1,3,2], K=3)",
    description: "Reuses rolling-sum kernel to find earliest minimum sum 6 at [3, 6).",
    input: {
      mode: "minimum-fixed-sum",
      values: [2, 1, 5, 1, 3, 2],
      windowSize: 3,
    },
  },
  {
    id: "sw-max-average",
    label: "Maximum Average ([1,12,-5,-6,50,3], K=4)",
    description: "Maximizes fixed sum (51) and performs one final division to yield 12.75.",
    input: {
      mode: "maximum-average",
      values: [1, 12, -5, -6, 50, 3],
      windowSize: 4,
    },
  },
  {
    id: "sw-first-negative",
    label: "First Negative ([12,-1,-7,8,-15,30,16,28], K=3)",
    description: "Bounded queue tracking negative element indices per complete window.",
    input: {
      mode: "first-negative",
      values: [12, -1, -7, 8, -15, 30, 16, 28],
      windowSize: 3,
    },
  },
  {
    id: "sw-distinct-count",
    label: "Distinct Count ([1,2,1,3,4,2,3], K=4)",
    description: "Live frequency-map distinct count [3, 4, 4, 3] deleting zero counts.",
    input: {
      mode: "distinct-count",
      values: [1, 2, 1, 3, 4, 2, 3],
      windowSize: 4,
    },
  },
  {
    id: "sw-consecutive-ones",
    label: "Max Consecutive Ones (K=2)",
    description: "Longest binary window with at most 2 zero flips -> length 6 at [4, 10).",
    input: {
      mode: "maximum-consecutive-ones",
      values: [1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0],
      budgetK: 2,
    },
  },
  {
    id: "sw-unique-substring",
    label: "Unique Substring ('abcabcbb')",
    description: "Variable contraction finding earliest length-3 unique window 'abc'.",
    input: {
      mode: "longest-unique-substring",
      variant: "frequency-contraction",
      textInput: "abcabcbb",
    },
  },
  {
    id: "sw-unique-abba",
    label: "Last-Seen Guard ('abba')",
    description: "Demonstrates why left = max(left, prev + 1) prevents backward pointer jumps.",
    input: {
      mode: "longest-unique-substring",
      variant: "last-seen-jump",
      textInput: "abba",
    },
  },
  {
    id: "sw-at-most-k",
    label: "At Most K Distinct ('eceba', K=2)",
    description: "Contracts whenever live character kinds exceed 2 -> 'ece' (length 3).",
    input: {
      mode: "at-most-k-distinct",
      textInput: "eceba",
      distinctLimit: 2,
    },
  },
  {
    id: "sw-exactly-k",
    label: "Exactly K Distinct ('aabacbebebe', K=3)",
    description: "Maintains distinctCount <= 3 and records only when distinctCount === 3 -> 'cbebebe'.",
    input: {
      mode: "exactly-k-distinct",
      textInput: "aabacbebebe",
      distinctLimit: 3,
    },
  },
  {
    id: "sw-min-subarray",
    label: "Minimum Subarray Sum ([2,3,1,2,4,3], T=7)",
    description: "Non-negative contraction shrinking onto shortest range [4, 6) of length 2.",
    input: {
      mode: "minimum-subarray-sum",
      values: [2, 3, 1, 2, 4, 3],
      targetSum: 7,
    },
  },
  {
    id: "sw-permutation",
    label: "Permutation in String ('eidbaooo' / 'ab')",
    description: "Matches contiguous multiplicity window [3, 5) ('ba').",
    input: {
      mode: "permutation-in-string",
      textInput: "eidbaooo",
      patternInput: "ab",
    },
  },
  {
    id: "sw-anagrams",
    label: "Find All Anagrams ('cbaebabacd' / 'abc')",
    description: "Finds every overlapping anagram start index -> [0, 6].",
    input: {
      mode: "find-anagrams",
      textInput: "cbaebabacd",
      patternInput: "abc",
    },
  },
  {
    id: "sw-min-window",
    label: "Minimum Window ('ADOBECODEBANC' / 'ABC')",
    description: "Expands until formed === requiredKinds and contracts to 'BANC' [9, 13).",
    input: {
      mode: "minimum-window-substring",
      textInput: "ADOBECODEBANC",
      patternInput: "ABC",
    },
  },
  {
    id: "sw-char-replacement",
    label: "Character Replacement ('AABABBA', K=1)",
    description: "Longest window transformable with <= 1 replacement -> length 4 [0, 4).",
    input: {
      mode: "character-replacement",
      variant: "historical-max",
      textInput: "AABABBA",
      budgetK: 1,
    },
  },
  {
    id: "sw-sliding-max",
    label: "Sliding Window Max ([1,3,-1,-3,5,3,6,7], K=3)",
    description: "Decreasing monotonic circular deque yielding [3, 3, 5, 5, 6, 7].",
    input: {
      mode: "sliding-maximum",
      values: [1, 3, -1, -3, 5, 3, 6, 7],
      windowSize: 3,
    },
  },
  {
    id: "sw-sliding-min",
    label: "Sliding Window Min ([1,3,-1,-3,5,3,6,7], K=3)",
    description: "Increasing monotonic circular deque yielding [-1, -3, -3, -3, 3, 3].",
    input: {
      mode: "sliding-minimum",
      values: [1, 3, -1, -3, 5, 3, 6, 7],
      windowSize: 3,
    },
  },
] as const

export function getSlidingWindowPresetInput(
  presetId: InputPresetId,
): Partial<SlidingWindowInput> | null {
  const match = SLIDING_WINDOW_PRESET_SPECS.find((p) => p.id === presetId)
  return match ? { ...match.input } : null
}
