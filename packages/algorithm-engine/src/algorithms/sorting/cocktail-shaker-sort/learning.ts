import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface CocktailPracticeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const COCKTAIL_SORT_PRACTICE_QUESTIONS: readonly CocktailPracticeQuestion[] = [
  {
    id: "cocktail-early-exit-direction",
    prompt:
      "A backward sweep finishes across [left, right] with swapped = false. Should Cocktail Shaker Sort launch the next forward sweep?",
    options: [
      "No. Every adjacent pair in the active range passed without a swap, so the active range is sorted and execution stops.",
      "Yes, to verify the left boundary contraction one extra time.",
      "Yes, because stability requires alternating directions an even number of times.",
      "Only when n is odd.",
    ],
    correctIndex: 0,
    explanation:
      "If any full sweep over [left, right] triggers zero exchanges, no adjacent inversion exists inside [left, right], so early exit guarantees sorted output.",
  },
  {
    id: "cocktail-turtle-advantage",
    prompt:
      "Why does Cocktail Shaker Sort perform significantly fewer comparisons than optimized Bubble Sort on [2, 3, 4, 5, 6, 7, 8, 1]?",
    options: [
      "The backward sweep carries 1 six positions leftward back to index 0 inside Sweep #2 rather than advancing one slot per forward pass",
      "Because Cocktail Shaker Sort uses long-distance gap jumps across half the array",
      "Because Cocktail Shaker Sort swaps equal adjacent keys greedily",
      "Because it avoids counting forward comparisons",
    ],
    correctIndex: 0,
    explanation:
      "Smallest-last inputs expose the unidirectional turtle bottleneck in Bubble Sort (1 moves 1 slot per pass); Cocktail Shaker Sort sweeps backward in one pass.",
  },
  {
    id: "cocktail-comparison-operator",
    prompt:
      "During a backward sweep moving right-to-left at index i, how must elements be compared to keep ascending stability?",
    options: [
      "a[i - 1] < a[i]",
      "a[i - 1] >= a[i]",
      "a[i - 1] > a[i]",
      "a[i] > a[i + 2]",
    ],
    correctIndex: 2,
    explanation:
      "Direction reverses only index iteration order; ascending strict `>` comparison (a[i - 1] > a[i]) never swaps equal elements.",
  },
  {
    id: "cocktail-average-complexity",
    prompt:
      "Does bidirectional traversal improve Cocktail Shaker Sort's asymptotic average-case time complexity under uniformly random permutations?",
    options: [
      "Yes, it improves to Θ(n log n)",
      "Yes, it improves to Θ(n)",
      "No, it remains Θ(n²) because total swaps still match Θ(n²) expected inversions",
      "Only when combined with negative integers",
    ],
    correctIndex: 2,
    explanation:
      "Total swaps equal the initial inversion count (~n²/4 on random permutations), keeping average-case runtime Θ(n²).",
  },
] as const

export const COCKTAIL_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["sorting/fundamentals", "complexity/asymptotic-notation"],
  learningObjectives: [
    "cocktail-shaker-dual-boundaries",
    "cocktail-shaker-turtle-movement",
    "cocktail-shaker-bidirectional-early-exit",
  ],
  relatedAlgorithmIds: ["bubble-sort", "selection-sort", "shell-sort"],
  roadmapNodeIds: ["sorting-cocktail-shaker-sort", "sorting-comparison"],
  practiceExerciseIds: [
    "cocktail-direction-prediction",
    "cocktail-boundary-prediction",
    "cocktail-comparison-prediction",
    "cocktail-early-exit-check",
    "cocktail-stability-check",
    "cocktail-complexity-check",
  ],
  passiveReplayAwardsXp: false,
}
