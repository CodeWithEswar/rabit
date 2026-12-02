import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const LINEAR_SEARCH_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.searching.linear-search"],
  learningObjectives: [
    "Prove correctness and termination of sequential search without sorting preconditions.",
    "Distinguish first-occurrence early termination from canonical forward last- and all-occurrence scans.",
    "Derive Θ(1) best, (n + 1) / 2 uniform successful expected, and Θ(n) worst-case comparison counts.",
  ],
  relatedAlgorithmIds: [],
  roadmapNodeIds: ["searching-foundations"],
  practiceExerciseIds: [
    "linear-search-predict-comparisons",
    "linear-search-mode-duplicates",
    "linear-search-absent-target",
  ],
  passiveReplayAwardsXp: false,
}

export interface LinearSearchPracticeQuestion {
  id: string
  prompt: string
  choices: readonly string[]
  correctIndex: number
  explanation: string
}

export const LINEAR_SEARCH_PRACTICE_QUESTIONS: readonly LinearSearchPracticeQuestion[] =
  [
    {
      id: "ls-comparisons-first",
      prompt:
        "How many equality comparisons does first-occurrence Linear Search perform on [12, 8, 17, 5, 21, 5] when target = 5?",
      choices: [
        "3 comparisons",
        "4 comparisons",
        "5 comparisons",
        "6 comparisons",
      ],
      correctIndex: 1,
      explanation:
        "Indices 0 (12), 1 (8), 2 (17) mismatch, and index 3 (5) matches target = 5. First-occurrence mode returns immediately at index 3 after 4 comparisons.",
    },
    {
      id: "ls-duplicates-modes",
      prompt:
        "On [12, 5, 8, 5, 21, 5, 9] searching for 5, what do first, last, and all occurrence modes return?",
      choices: [
        "First: 1, Last: 5, All: [1, 3, 5]",
        "First: 2, Last: 6, All: [2, 4, 6]",
        "First: 5, Last: 1, All: [5, 3, 1]",
        "First: 1, Last: 1, All: [1]",
      ],
      correctIndex: 0,
      explanation:
        "Zero-based matching positions for 5 are 1, 3, and 5. First returns smallest index (1), last updates through index 5, and all collects [1, 3, 5].",
    },
    {
      id: "ls-absent-cost",
      prompt:
        "When target 7 is absent from an unsorted array of length n = 6, what distinguishes first-occurrence and all-occurrence scan cost?",
      choices: [
        "First-occurrence stops at n / 2 comparisons",
        "Both perform exactly 6 element comparisons across indices 0..5",
        "All-occurrence performs 12 comparisons",
        "First-occurrence sorts the array first",
      ],
      correctIndex: 1,
      explanation:
        "Without any ordering property, proving absence requires inspecting every element in [0..n - 1], so both execute all n = 6 equality comparisons.",
    },
  ]
