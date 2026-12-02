import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export interface ShellSortPracticeQuestion {
  id: string
  prompt: string
  options: readonly string[]
  correctIndex: number
  explanation: string
}

export const SHELL_SORT_PRACTICE_QUESTIONS: readonly ShellSortPracticeQuestion[] = [
  {
    id: "shell-halving-trap",
    prompt:
      "Why can Shell's original n/2 halving schedule degrade to Θ(n²) on adversarial inputs?",
    options: [
      "Because halving gaps that remain powers of 2 keep even and odd indices isolated until the final h = 1 pass",
      "Because Shell Sort uses recursion whose depth equals n",
      "Because halving gaps always generate duplicate swap instructions",
      "Because gap = 1 is omitted on power-of-two array lengths",
    ],
    correctIndex: 0,
    explanation:
      "When gaps share common factors (such as 8, 4, 2), all even indices only compare with even indices and odd with odd until h = 1.",
  },
  {
    id: "shell-instability-reason",
    prompt:
      "For [2A, 2B, 1, 3] sorted with gaps [2, 1], why is Shell Sort unstable even though its inner h-insertion uses strict '>'?",
    options: [
      "Strict '>' skips equal neighbors only inside one gap pass",
      "During gap h = 2, G0 compares [2A, 1] without seeing 2B in G1, jumping 1 left of 2B and moving 2A after 2B",
      "Shell Sort swaps random endpoints before each gap",
      "The final gap = 1 reverses adjacent duplicate pairs",
    ],
    correctIndex: 1,
    explanation:
      "Long-distance gapped movements operate on independent remainder groups, so 2A (index 0) and 2B (index 1) belong to G0 and G1 respectively and cross over.",
  },
  {
    id: "shell-single-gap-equivalence",
    prompt:
      "What does Shell Sort reduce to when executed with the custom single-element gap sequence [1]?",
    options: [
      "Selection Sort (minimum scan per index)",
      "Merge Sort without auxiliary arrays",
      "Standard adjacent Insertion Sort",
      "Counting Sort with unit buckets",
    ],
    correctIndex: 2,
    explanation:
      "With gap = 1 alone, every loop step compares a[j - 1] > key and shifts one slot right — identical to Insertion Sort.",
  },
  {
    id: "shell-last-gap-one",
    prompt:
      "Why must every valid Shell Sort gap sequence terminate cleanly at gap h = 1?",
    options: [
      "To verify h-sortedness across every adjacent pair and guarantee global order",
      "To allocate one temporary bucket per element",
      "Because Ciura's sequence stops at 4",
      "To make the algorithm stable on duplicate keys",
    ],
    correctIndex: 0,
    explanation:
      "Earlier gaps h > 1 guarantee h-sortedness (every stride-h pair ordered) and drastically reduce inversions, while h = 1 resolves any remaining adjacent inversions.",
  },
] as const

export const SHELL_SORT_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["sorting/fundamentals", "complexity/asymptotic-notation"],
  learningObjectives: [
    "shell-sort-gap-diminishing",
    "shell-sort-interleaved-subarrays",
    "shell-sort-instability-long-jumps",
  ],
  relatedAlgorithmIds: ["insertion-sort", "merge-sort", "quick-sort"],
  roadmapNodeIds: ["sorting-shell-sort", "sorting-comparison"],
  practiceExerciseIds: [
    "shell-predict-first-gap",
    "shell-trace-group-elements",
    "shell-predict-shift-target",
    "shell-choose-better-sequence",
    "shell-explain-instability",
    "shell-custom-gap-1-equivalence",
  ],
  passiveReplayAwardsXp: false,
}
