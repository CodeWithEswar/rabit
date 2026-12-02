import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const BINARY_SEARCH_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.searching.binary-search"],
  learningObjectives: [
    "Prove correctness and termination of inclusive [low, high] and half-open [low, high) binary searches.",
    "Compute overflow-safe midpoints via low + Math.floor((high - low) / 2).",
    "Distinguish standard matching, duplicate first/last boundaries, and lower/upper insertion bounds.",
    "Analyze why single-branch binary search takes O(log n) worst-case probes vs O(n) sequential search.",
  ],
  relatedAlgorithmIds: ["linear-search"],
  roadmapNodeIds: ["searching-foundations", "binary-search-divide-conquer"],
  practiceExerciseIds: [
    "binary-search-next-midpoint",
    "binary-search-bounds-count",
    "binary-search-probe-bound",
  ],
  passiveReplayAwardsXp: false,
}

export interface BinarySearchPracticeQuestion {
  id: string
  prompt: string
  choices: readonly string[]
  correctIndex: number
  explanation: string
}

export const BINARY_SEARCH_PRACTICE_QUESTIONS: readonly BinarySearchPracticeQuestion[] =
  [
    {
      id: "bs-q-midpoint",
      prompt:
        "On [3, 8, 12, 19, 24, 31, 37] with target = 23, low = 0, high = 6, after probing mid = 3 (a[3] = 19), what is the next active range?",
      choices: [
        "low = 0, high = 2",
        "low = 3, high = 6",
        "low = 4, high = 6",
        "low = 0, high = 6",
      ],
      correctIndex: 2,
      explanation:
        "Since a[3] = 19 < 23, indices [0..3] cannot hold target, so low advances past mid to low = 3 + 1 = 4 while high stays 6.",
    },
    {
      id: "bs-q-probe-bound",
      prompt:
        "What is the maximum number of midpoint probes standard inclusive Binary Search performs on a sorted array of n = 1,024 elements?",
      choices: ["10 probes", "11 probes", "32 probes", "1,024 probes"],
      correctIndex: 1,
      explanation:
        "For n > 0, P_max(n) = floor(log2(1024)) + 1 = 10 + 1 = 11 probes in the worst case.",
    },
    {
      id: "bs-q-bounds-count",
      prompt:
        "Given [2, 4, 4, 4, 7, 9, 12] and target = 4, what are lowerBound(4) and upperBound(4)?",
      choices: [
        "lowerBound = 1, upperBound = 3 (count 2)",
        "lowerBound = 1, upperBound = 4 (count 3)",
        "lowerBound = 0, upperBound = 4 (count 4)",
        "lowerBound = 3, upperBound = 4 (count 1)",
      ],
      correctIndex: 1,
      explanation:
        "lowerBound returns the first index >= 4 (index 1); upperBound returns the first index strictly > 4 (index 4, where a[4] = 7). upperBound - lowerBound = 4 - 1 = 3 matching elements.",
    },
    {
      id: "bs-q-overflow",
      prompt:
        "Why do production C, C++, and Java implementations write low + (high - low) / 2 instead of (low + high) / 2?",
      choices: [
        "It executes fewer CPU instructions per loop",
        "It prevents signed integer overflow when low + high exceeds INT_MAX",
        "It works on unsorted linked lists without random access",
        "It changes runtime complexity from O(log n) to O(1)",
      ],
      correctIndex: 1,
      explanation:
        "For large arrays where low + high > 2^31 - 1, adding low + high wraps negative in signed 32-bit integers, whereas (high - low) stays non-negative and <= array length.",
    },
  ]
