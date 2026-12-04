import type { InputPresetId } from "../../../core/contracts"
import type { TwoPointersInput } from "./schema"

export const TWO_POINTERS_CLASSIC_VALUES = [1, 2, 4, 6, 9, 11, 14] as const
export const TWO_POINTERS_CLASSIC_TARGET = 13

export interface TwoPointersPresetSpec {
  id: InputPresetId
  label: string
  description: string
  input: Partial<TwoPointersInput>
}

export const TWO_POINTERS_PRESET_SPECS: readonly TwoPointersPresetSpec[] = [
  {
    id: "tp-pair-classic",
    label: "Pair Sum Match ([1,2,4,6,9,11,14], T=13)",
    description: "Sorted pair sum converging cleanly onto indices [1, 5].",
    input: {
      mode: "pair-sum",
      values: [1, 2, 4, 6, 9, 11, 14],
      target: 13,
      findAllMatches: false,
      sortAndSearch: false,
    },
  },
  {
    id: "tp-pair-movement",
    label: "Left & Right Shrink (T=18)",
    description: "Exercises both left and right shrinkage steps on sorted numbers.",
    input: {
      mode: "pair-sum",
      values: [2, 5, 7, 11, 15, 20],
      target: 18,
      findAllMatches: false,
      sortAndSearch: false,
    },
  },
  {
    id: "tp-pair-missing",
    label: "No Matching Pair (T=19)",
    description: "Exhausts the sorted window until left === right without match.",
    input: {
      mode: "pair-sum",
      values: [2, 5, 7, 11, 15],
      target: 19,
      findAllMatches: false,
      sortAndSearch: false,
    },
  },
  {
    id: "tp-pair-duplicate",
    label: "Duplicate Pair Matches (T=6)",
    description: "Sorted duplicates discovering all index/value pairs summing to 6.",
    input: {
      mode: "pair-sum",
      values: [1, 2, 2, 3, 4, 4, 5],
      target: 6,
      findAllMatches: true,
      sortAndSearch: false,
    },
  },
  {
    id: "tp-triplet-classic",
    label: "3Sum Standard ([-4,-1,-1,0,1,2], T=0)",
    description: "Classic 3Sum with duplicate anchor and inner pointer deduplication.",
    input: {
      mode: "triplet-sum",
      values: [-4, -1, -1, 0, 1, 2],
      target: 0,
      uniqueTriplets: true,
      sortAndSearch: false,
    },
  },
  {
    id: "tp-triplet-zeroes",
    label: "3Sum All Zeroes ([0,0,0,0], T=0)",
    description: "Edge case producing one unique triplet [0,0,0].",
    input: {
      mode: "triplet-sum",
      values: [0, 0, 0, 0],
      target: 0,
      uniqueTriplets: true,
      sortAndSearch: false,
    },
  },
  {
    id: "tp-reversal",
    label: "In-Place Reversal ([3,6,9,12,15])",
    description: "Opposite-direction in-place swaps reusing reverseRangeKernel.",
    input: {
      mode: "array-reversal",
      values: [3, 6, 9, 12, 15],
      reversalStrategy: "iterative",
    },
  },
  {
    id: "tp-palindrome",
    label: "Unicode Alphanumeric Palindrome",
    description: "Normalizes punctuation and case to verify 'A man, a plan, a canal: Panama'.",
    input: {
      mode: "palindrome",
      textInput: "A man, a plan, a canal: Panama",
      palindromeNormalize: true,
    },
  },
  {
    id: "tp-dedup",
    label: "Remove Duplicates ([0,0,1,1,1,2,2,3,3,4])",
    description: "Compacts sorted runs in-place down to unique prefix length k = 5.",
    input: {
      mode: "remove-duplicates",
      values: [0, 0, 1, 1, 1, 2, 2, 3, 3, 4],
    },
  },
  {
    id: "tp-remove-element",
    label: "Remove Value 2 ([0,1,2,2,3,0,4,2])",
    description: "Same-direction write compaction filtering out target value 2.",
    input: {
      mode: "remove-element",
      values: [0, 1, 2, 2, 3, 0, 4, 2],
      removeTargetValue: 2,
    },
  },
  {
    id: "tp-move-zeroes",
    label: "Move Zeroes ([0,1,0,3,12])",
    description: "Preserves non-zero relative ordering and swaps/zeros trailing suffix.",
    input: {
      mode: "move-zeroes",
      values: [0, 1, 0, 3, 12],
    },
  },
  {
    id: "tp-merge",
    label: "Merge Sorted ([1,3,5,7] + [2,4,6,8])",
    description: "Merges two ascending arrays via forward buffer or backward in-place writes.",
    input: {
      mode: "merge-sorted",
      values: [1, 3, 5, 7],
      arrayB: [2, 4, 6, 8],
      mergeDirection: "backward",
    },
  },
  {
    id: "tp-intersection",
    label: "Sorted Intersection ([1,2,2,4,6] & [2,2,3,6])",
    description: "Dual-pointer sorted array intersection emitting common elements.",
    input: {
      mode: "sorted-intersection",
      values: [1, 2, 2, 4, 6],
      arrayB: [2, 2, 3, 6],
      intersectionMode: "unique",
    },
  },
  {
    id: "tp-squares",
    label: "Sorted Squares ([-7,-3,2,3,11])",
    description: "Squares signed ascending array by choosing larger outer magnitude from ends.",
    input: {
      mode: "sorted-squares",
      values: [-7, -3, 2, 3, 11],
    },
  },
  {
    id: "tp-container",
    label: "Container With Most Water ([1,8,6,2,5,4,8,3,7])",
    description: "Classic 9-bar height profile achieving peak rectangular area = 49.",
    input: {
      mode: "container-water",
      values: [1, 8, 6, 2, 5, 4, 8, 3, 7],
    },
  },
  {
    id: "tp-rain-water",
    label: "Trapping Rain Water ([0,1,0,2,1,0,1,3,2,1,2,1])",
    description: "Classic elevation terrain accumulating 6 units of trapped rainwater.",
    input: {
      mode: "trapping-rain-water",
      values: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1],
    },
  },
  {
    id: "tp-cycle",
    label: "Floyd Cycle (Entry Index 2)",
    description: "6-node successor chain entering a cycle of length 4 at index 2.",
    input: {
      mode: "cycle-detection",
      nextIndices: [1, 2, 3, 4, 5, 2],
      cycleStartIndex: 0,
    },
  },
  {
    id: "tp-acyclic",
    label: "Acyclic Chain ([1,2,3,-1])",
    description: "Linear pointer chain terminating at null (-1) with no cycle.",
    input: {
      mode: "cycle-detection",
      nextIndices: [1, 2, 3, -1],
      cycleStartIndex: 0,
    },
  },
  {
    id: "tp-self-loop",
    label: "Self Loop ([0])",
    description: "Immediate cycle at entry 0 with cycle length 1.",
    input: {
      mode: "cycle-detection",
      nextIndices: [0],
      cycleStartIndex: 0,
    },
  },
  {
    id: "tp-empty",
    label: "Empty Input ([])",
    description: "Boundary case verifying safe O(1) zero-step termination.",
    input: {
      mode: "pair-sum",
      values: [],
      target: 10,
    },
  },
  {
    id: "tp-singleton",
    label: "Singleton ([42])",
    description: "Boundary case for single-element termination without pair comparison.",
    input: {
      mode: "pair-sum",
      values: [42],
      target: 42,
    },
  },
] as const

export function getTwoPointersPresetInput(
  presetId: InputPresetId,
): Partial<TwoPointersInput> | null {
  const match = TWO_POINTERS_PRESET_SPECS.find((p) => p.id === presetId)
  return match ? { ...match.input } : null
}
