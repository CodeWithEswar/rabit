import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface PrefixSumKnowledgeQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export const PREFIX_SUM_LEARNING = {
  summary:
    "Prefix Sum precomputes cumulative sums in Θ(n) so arbitrary static interval sums, averages, target frequencies, and 2D rectangle sums execute in Θ(1) via subtraction/inclusion-exclusion.",
  objectives: [
    "Contrast inclusive P[0..n-1] against exclusive P[0..n] with sentinel zero P[0] = 0 and uniform formula P[R+1] - P[L].",
    "Distinguish preprocessing cost Θ(n) + query cost Θ(1) from total Θ(n + q) across q queries.",
    "Apply freq[0] = 1 and lookup-before-insertion to count subarrays summing to K in expected Θ(n) time even with negative values.",
    "Evaluate 2D rectangle sums via four-term inclusion-exclusion P[b+1][r+1] - P[t][r+1] - P[b+1][l] + P[t][l].",
  ],
  knowledgeChecks: [
    {
      id: "ps-q1",
      prompt:
        "For A = [3, 1, 4, 2, 5, 6, 2] and exclusive prefix P = [0, 3, 4, 8, 10, 15, 21, 23], what computes the inclusive sum of A[2..5]?",
      options: [
        "P[6] - P[2] = 21 - 4 = 17",
        "P[5] - P[2] = 15 - 4 = 11",
        "P[5] - P[1] = 15 - 3 = 12",
        "P[6] - P[3] = 21 - 8 = 13",
      ],
      correctIndex: 0,
      explanation:
        "With zero-indexed exclusive prefix sums, P[i] sums the first i elements A[0..i-1], so sum(A[L..R]) = P[R + 1] - P[L] = P[6] - P[2] = 21 - 4 = 17.",
    },
    {
      id: "ps-q2",
      prompt:
        "Why does Subarray Sum Equals K initialize frequency[0] = 1 and look up frequency.get(prefix - K) BEFORE inserting the current prefix?",
      options: [
        "So subarrays starting at index 0 are counted when prefix == K, and K = 0 never counts a 0-length empty subarray at the current index",
        "To avoid integer overflow when all array values are negative",
        "Because a Set<number> only stores distinct values rather than frequencies",
        "To force the prefix array to stay strictly increasing",
      ],
      correctIndex: 0,
      explanation:
        "freq[0] = 1 represents the empty prefix before index 0 so prefix - K == 0 finds subarrays [0..i]. Looking up before updating ensures an element never matches itself to create a 0-length interval when K = 0.",
    },
    {
      id: "ps-q3",
      prompt:
        "Why does the 2D rectangle query formula P[b+1][r+1] - P[t][r+1] - P[b+1][l] + P[t][l] add back P[t][l] at the end?",
      options: [
        "Because the top-left corner rectangle A[0..t-1][0..l-1] was subtracted twice (once inside upper strip and once inside left strip)",
        "Because exclusive 2D prefixes omit the bottom-right element A[b][r]",
        "To normalize negative integer matrix elements",
        "Because P has dimensions r x c rather than (r+1) x (c+1)",
      ],
      correctIndex: 0,
      explanation:
        "Subtracting P[t][r+1] (rows < t) and P[b+1][l] (cols < l) both subtract their shared intersection P[t][l] twice; inclusion-exclusion restores P[t][l] once.",
    },
  ],
} as const

export const PREFIX_SUM_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["algorithms/arrays", "algorithms/arrays/prefix-sum"],
  learningObjectives: [...PREFIX_SUM_LEARNING.objectives],
  relatedAlgorithmIds: ["array-rotation", "array-reversal", "array-traversal"],
  roadmapNodeIds: ["cs-foundations"],
  practiceExerciseIds: PREFIX_SUM_LEARNING.knowledgeChecks.map((q) => q.id),
  passiveReplayAwardsXp: false,
}
