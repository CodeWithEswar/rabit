import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const EXPONENTIAL_SEARCH_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.searching.exponential-search"],
  learningObjectives: [
    "Trace Exponential Search across initial index-0 verification, exponential range doubling (1 -> 2 -> 4 -> 8 -> ...), and bounded Binary Search.",
    "Derive candidate bounds [floor(bound / 2) + 1, min(bound, n - 1)] cleanly without accessing out-of-bounds memory.",
    "Prove the position-sensitive bound O(log(p + 2)) and distinguish it from direct Binary Search's Θ(log n) when targets appear near index 0 vs near index n - 1.",
    "Explain why range expansion never exits early on a[bound] === target in first-occurrence mode.",
  ],
  relatedAlgorithmIds: [
    "binary-search",
    "interpolation-search",
    "jump-search",
    "linear-search",
  ],
  roadmapNodeIds: ["searching-foundations", "exponential-search-doubling"],
  practiceExerciseIds: [
    "exp-stopping-bound",
    "exp-candidate-low",
    "exp-candidate-high-oob",
    "exp-duplicate-mode",
    "exp-position-sensitive",
  ],
  passiveReplayAwardsXp: false,
}

export interface ExponentialSearchPracticeQuestion {
  id: string
  prompt: string
  choices: readonly string[]
  correctIndex: number
  explanation: string
}

export const EXPONENTIAL_SEARCH_PRACTICE_QUESTIONS: readonly ExponentialSearchPracticeQuestion[] =
  [
    {
      id: "exp-candidate-bounds",
      prompt:
        "For sorted array [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] searching for 70, expansion stops at bound = 8 (a[8] = 90 >= 70). Which candidate interval enters Binary Search?",
      choices: [
        "[4, 8] (width 5)",
        "[5, 8] (width 4)",
        "[1, 8] (width 8)",
        "[5, 9] (width 5)",
      ],
      correctIndex: 1,
      explanation:
        "Index floor(8 / 2) = 4 already tested a[4] = 50 < 70, so the canonical kernel sets low = floor(8 / 2) + 1 = 5 and high = min(8, 9) = 8.",
    },
    {
      id: "exp-out-of-bounds",
      prompt:
        "In a 10-element array [10..100] searching for 100, bound doubles from 8 to 16 (>= n). What must happen next?",
      choices: [
        "Clamp high = min(16, 9) = 9 and inspect candidate [9, 9] without ever reading a[16].",
        "Read a[16] first and ignore undefined.",
        "Restart bound expansion from bound = 1.",
        "Return -1 immediately because bound exceeded n.",
      ],
      correctIndex: 0,
      explanation:
        "Stopping while (bound < n) before indexing guarantees array[16] is never dereferenced. Candidate bounds become low = floor(16 / 2) + 1 = 9 and high = min(16, 9) = 9.",
    },
    {
      id: "exp-first-occurrence",
      prompt:
        "On [1, 2, 3, 4, 7, 7, 7, 7, 7, 9] with target = 7 in first-occurrence mode, expansion hits a[4] = 7. Why can't we return index 4 right away in general?",
      choices: [
        "Earlier indices inside [floor(bound / 2) + 1, bound] (or when bound = 8 catches duplicates at index 5..7) could hold an earlier occurrence of target.",
        "Binary Search always overwrites expansion results.",
        "Because a[4] might not equal target.",
        "Index 4 is excluded from candidate bounds.",
      ],
      correctIndex: 0,
      explanation:
        "Stopping on a[bound] >= target and running bounded Binary Search over [floor(bound / 2) + 1, min(bound, n - 1)] guarantees every earlier match between the previous bound and current bound is checked.",
    },
    {
      id: "exp-complexity-comparison",
      prompt:
        "When does Exponential Search outperform direct Binary Search on element reads, and when can it take more reads?",
      choices: [
        "Outperforms near the beginning via O(log(p + 2)); near the end, doubling probes add log2(n) overhead before Binary Search runs.",
        "Always uses fewer reads at every array position.",
        "Only faster on unsorted arrays.",
        "Always uses O(sqrt(n)) reads.",
      ],
      correctIndex: 0,
      explanation:
        "For tiny matching index p, ~log2(p) doublings quickly isolate a tiny interval, whereas targets near n - 1 pay both log2(n) expansion probes and ~log2(n/2) binary probes.",
    },
    {
      id: "exp-empty-candidate",
      prompt:
        "In [10, 20, 30, 40, 50] with target = 100, bound hits 8. What are candidate low and high?",
      choices: [
        "low = 5, high = 4 (empty interval -> returns -1 with 0 binary probes)",
        "low = 4, high = 4",
        "low = 0, high = 4",
        "low = 5, high = 8",
      ],
      correctIndex: 0,
      explanation:
        "Since stopping bound 8 >= 5, low = floor(8 / 2) + 1 = 5 and high = min(8, 4) = 4. Because low > high, Binary Search executes 0 iterations and returns -1 cleanly.",
    },
  ]
