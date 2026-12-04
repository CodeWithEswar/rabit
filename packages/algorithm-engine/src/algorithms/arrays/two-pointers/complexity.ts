import type { ComplexityDefinition } from "../../../core/contracts"
import type { TwoPointerMode } from "../../../structures/arrays/two-pointers-state"

export interface TwoPointersModeComplexity {
  mode: TwoPointerMode
  timeComplexity: string
  spaceComplexity: string
  inPlace: boolean
  precondition: string
  monotoneReason: string
}

export const TWO_POINTERS_MODE_COMPLEXITIES: Record<
  TwoPointerMode,
  TwoPointersModeComplexity
> = {
  "opposite-direction": {
    mode: "opposite-direction",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    inPlace: true,
    precondition: "Random-access array [0..n-1]",
    monotoneReason: "left increases and right decreases without backtracking across n total steps.",
  },
  "same-direction": {
    mode: "same-direction",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    inPlace: true,
    precondition: "Random-access array [0..n-1]",
    monotoneReason: "slow and fast never move backward; at most 2n pointer increments total.",
  },
  "pair-sum": {
    mode: "pair-sum",
    timeComplexity: "O(n) sorted · O(n log n) if unsorted",
    spaceComplexity: "O(1) kernel · O(n) index-map sort",
    inPlace: true,
    precondition: "Ascending sorted input A[0] <= ... <= A[n-1]",
    monotoneReason: "Ascending order makes sum monotone in each pointer, eliminating an entire row/column per comparison.",
  },
  "triplet-sum": {
    mode: "triplet-sum",
    timeComplexity: "O(n^2)",
    spaceComplexity: "O(1) auxiliary (+ output)",
    inPlace: false,
    precondition: "Ascending sorted input",
    monotoneReason: "Each of O(n) fixed anchors launches an O(n) monotonic two-pointer scan.",
  },
  "array-reversal": {
    mode: "array-reversal",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1) iterative · O(n) recursive",
    inPlace: true,
    precondition: "None",
    monotoneReason: "Performs exactly floor(n / 2) symmetric swaps.",
  },
  palindrome: {
    mode: "palindrome",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1) exact · O(n) normalized buffer",
    inPlace: true,
    precondition: "Unicode codepoint stream",
    monotoneReason: "Symmetric outer pairs compare once per position and exit early on first mismatch.",
  },
  "remove-duplicates": {
    mode: "remove-duplicates",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    inPlace: true,
    precondition: "Ascending non-decreasing sorted input",
    monotoneReason: "Equal values sit contiguously, so fast scans forward once while write advances only on distinct values.",
  },
  "remove-element": {
    mode: "remove-element",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    inPlace: true,
    precondition: "None",
    monotoneReason: "write lags read by removed elements and overwrites slots at most once.",
  },
  "move-zeroes": {
    mode: "move-zeroes",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    inPlace: true,
    precondition: "None",
    monotoneReason: "Single monotonic pass preserves relative order of non-zero elements.",
  },
  "merge-sorted": {
    mode: "merge-sorted",
    timeComplexity: "O(m + n)",
    spaceComplexity: "O(m + n) forward · O(1) backward in-place",
    inPlace: true,
    precondition: "Both A and B sorted ascending",
    monotoneReason: "Forward appends smallest heads; backward fills A[m+n-1] downward without clobbering unread A.",
  },
  "sorted-intersection": {
    mode: "sorted-intersection",
    timeComplexity: "O(m + n)",
    spaceComplexity: "O(1) auxiliary (+ output)",
    inPlace: false,
    precondition: "Both A and B sorted ascending",
    monotoneReason: "Advancing the smaller frontier eliminates impossible matches across remaining elements.",
  },
  "sorted-squares": {
    mode: "sorted-squares",
    timeComplexity: "O(n)",
    spaceComplexity: "O(n) output buffer",
    inPlace: false,
    precondition: "Input sorted ascending (signed values allowed)",
    monotoneReason: "Maximum |x| always lies at left or right boundary, filling squared output from back to front.",
  },
  "container-water": {
    mode: "container-water",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    inPlace: true,
    precondition: "Non-negative bar heights",
    monotoneReason: "Advancing the shorter wall safely prunes every narrower pair sharing that limiting wall.",
  },
  "trapping-rain-water": {
    mode: "trapping-rain-water",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1) two-pointer",
    inPlace: true,
    precondition: "Non-negative elevation heights",
    monotoneReason: "The shorter outer boundary guarantees the opposite wall is tall enough, settling water immediately.",
  },
  "cycle-detection": {
    mode: "cycle-detection",
    timeComplexity: "O(lambda + mu) = O(n)",
    spaceComplexity: "O(1)",
    inPlace: true,
    precondition: "Valid successor indices next[i] in {-1, 0..n-1}",
    monotoneReason: "Hare closes modular gap mod L by 1 per step once inside the cycle.",
  },
}

export const twoPointersComplexity: ComplexityDefinition = {
  bestTime: "O(1) early exit / O(n) scan",
  averageTime: "O(n) (O(n^2) for 3Sum)",
  worstTime: "O(n) linear pass (O(n^2) 3Sum)",
  auxiliarySpace: "O(1) in-place (O(m+n) forward merge / O(n) sorted squares)",
  stable: true,
  inPlace: true,
  adaptive: true,
  online: false,
  recursive: false,
  strategy: "Monotonic Coordinated Dual Cursors",
  comparisonModel: "comparison",
  assumptions: [
    "Each monotonic pointer advances at most n times without nested brute-force restarts (amortized O(1) per element).",
    "Sorted-input modes validate ascending preconditions explicitly instead of mutating user inputs silently.",
    "Container With Most Water and Trapping Rain Water reduce brute-force O(n^2) and O(n) prefix-table checks down to O(1) space.",
    "Floyd cycle detection runs in O(lambda + mu) time and strictly O(1) auxiliary pointers without a visited hash set.",
  ],
  explanation:
    "Two Pointers replaces nested O(n^2) brute-force enumeration with two coordinated indices moving monotonically across sorted structure, complementary boundaries, or cycle graphs.",
}
