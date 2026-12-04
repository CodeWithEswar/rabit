import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface SuffixSumKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const SUFFIX_SUM_LEARNING = {
  summary:
    "Suffix Sum accumulates subarrays right-to-left in Θ(n) so static intervals cancel trailing regions via S[L] - S[R+1] in Θ(1), unifying bidirectional prefix-suffix identities, O(1)-space equilibrium and partitioning, and bounded BigInt Product Except Self.",
  objectives: [
    "Distinguish inclusive S[0..n-1], exclusive E[0..n-1] (excluding current element and A[0]), and sentinel-padded inclusive S[0..n] (S[n] = 0).",
    "Prove the reverse recurrence S[i] = A[i] + S[i+1] by backward induction and track exact input reads, suffix reads, additions, and sentinel writes.",
    "Cancel trailing regions via RangeSum(L, R) = S[L] - S[R+1] while reusing immutable snapshots across multiple queries.",
    "Apply TotalSum + running left sum to reduce equilibrium index and minimum-difference contiguous partition space from Θ(n) to Θ(1).",
    "Compute Product Except Self via forward prefix and backward suffix products without division, handling zeroes and negative numbers via bounded BigInt arithmetic.",
  ],
  knowledgeChecks: [
    {
      id: "ss-q1",
      prompt:
        "For A = [3, 1, 4, 2, 5, 6, 2] and padded inclusive suffix S = [23, 20, 19, 15, 13, 8, 2, 0], what computes RangeSum(2, 5)?",
      options: [
        "S[2] - S[6] = 19 - 2 = 17",
        "S[2] - S[5] = 19 - 8 = 11",
        "S[3] - S[6] = 15 - 2 = 13",
        "S[1] - S[5] = 20 - 8 = 12",
      ],
      correctIndex: 0,
      explanation:
        "Padded suffix S[i] = sum(A[i..n-1]) includes A[i], so S[2] = sum(A[2..6]) and S[6] = sum(A[6..6]) = 2; subtracting cancels A[6] yielding 19 - 2 = 17.",
    },
    {
      id: "ss-q2",
      prompt:
        "Why does an unpadded exclusive suffix E[i] = sum(A[i+1..n-1]) need A[0] when querying [0, R]?",
      options: [
        "Because E[0] strictly excludes A[0], so A[0] is never stored in any entry of E",
        "Because E[n-1] is always invalid unless A[0] == 0",
        "Because exclusive suffix arrays have length n + 1",
        "Because subtraction swaps L and R when L = 0",
      ],
      correctIndex: 0,
      explanation:
        "In exclusive form E[i] excludes A[i], so E[0] = A[1] + ... + A[n-1]; computing [0, R] must add A[0] explicitly via A[0] + E[0] - E[R].",
    },
    {
      id: "ss-q3",
      prompt:
        "How does the optimized equilibrium search compute right sum without building prefix and suffix arrays?",
      options: [
        "right = total - left - A[i], updating left += A[i] after comparing",
        "right = total - left + A[i], including pivot A[i] on the right side",
        "right = left + A[i], comparing against total",
        "By sorting A and scanning inward",
      ],
      correctIndex: 0,
      explanation:
        "Because total = left + A[i] + right where A[i] is excluded from both sides, subtracting both left and A[i] gives exact right in O(1) extra space.",
    },
    {
      id: "ss-q4",
      prompt:
        "Why must canonical Product Except Self avoid computing totalProduct / A[i]?",
      options: [
        "Division fails when A[i] == 0 and misses exact single-zero products (e.g. [1,2,0,4] -> [0,0,8,0])",
        "Integer division rounds negative numbers toward +Infinity",
        "Division takes Θ(n²) time per element",
        "Additive identity 0 gives the same product as 1",
      ],
      correctIndex: 0,
      explanation:
        "Dividing by zero is undefined; multiplying exclusive left and right products with identity 1n naturally evaluates [1,2,0,4] -> [0,0,8,0] and [0,2,0,4] -> [0,0,0,0].",
    },
  ],
} as const

export const SUFFIX_SUM_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["algorithms/arrays", "algorithms/arrays/suffix-sum"],
  learningObjectives: [...SUFFIX_SUM_LEARNING.objectives],
  relatedAlgorithmIds: ["prefix-sum", "array-rotation", "array-reversal", "array-traversal"],
  roadmapNodeIds: ["cs-foundations"],
  practiceExerciseIds: SUFFIX_SUM_LEARNING.knowledgeChecks.map((q) => q.id),
  passiveReplayAwardsXp: false,
}
