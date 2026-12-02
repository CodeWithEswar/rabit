import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const FIBONACCI_SEARCH_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.searching.fibonacci-search"],
  learningObjectives: [
    "Generate the covering Fibonacci triple (fibM2, fibM1, fibM) via iterative constant-space additions without preallocating a table.",
    "Track excluded prefix offset = -1 and compute clamped probe index min(offset + F(m-2), n - 1).",
    "Execute asymmetric left/right Fibonacci reductions and final offset + 1 candidate verification accurately.",
    "Distinguish Theta(log n) initialization additions from element reads and explain why total best-case complexity is Theta(log n).",
  ],
  relatedAlgorithmIds: [
    "binary-search",
    "exponential-search",
    "interpolation-search",
    "jump-search",
    "linear-search",
  ],
  roadmapNodeIds: ["searching-foundations", "fibonacci-search-partitioning"],
  practiceExerciseIds: [
    "fs-covering-window",
    "fs-probe-index",
    "fs-offset-left",
    "fs-canonical-complexity",
  ],
  passiveReplayAwardsXp: false,
}

export interface FibonacciWalkthroughStage {
  id: string
  title: string
  summary: string
  eventTypes: readonly string[]
}

export const FIBONACCI_SEARCH_WALKTHROUGH_STAGES: readonly FibonacciWalkthroughStage[] =
  [
    {
      id: "fibonacci-generation",
      title: "Generate covering Fibonacci triple",
      summary:
        "Iteratively compute 0, 1, 1, 2, 3, 5, 8, 13 until fibM >= n (for n = 10: triple (5, 8, 13), offset = -1).",
      eventTypes: [
        "fibonacci.generation_started",
        "fibonacci.number_generated",
        "fibonacci.initial_window_selected",
        "fibonacci.offset_initialized",
      ],
    },
    {
      id: "probe-and-right-shift",
      title: "First probe & right partition offset update",
      summary:
        "Probe min(-1 + 5, 9) = 4 (a[4] = 50 < 70): eliminate [0..4], set offset = 4, and reduce triple to (3, 5, 8).",
      eventTypes: [
        "fibonacci.probe_calculated",
        "element.read",
        "fibonacci.partition_selected",
        "fibonacci.window_updated",
        "fibonacci.offset_updated",
      ],
    },
    {
      id: "left-window-reduction",
      title: "Left partition without moving offset",
      summary:
        "Probe min(4 + 3, 9) = 7 (a[7] = 80 > 70): keep offset = 4 unchanged and reduce triple leftward to (1, 2, 3).",
      eventTypes: ["search.range_eliminated", "fibonacci.window_updated"],
    },
    {
      id: "final-candidate-or-match",
      title: "Match or final candidate resolution",
      summary:
        "Advance to probe 6 (a[6] = 70) or verify offset + 1 when fibM drops to 1.",
      eventTypes: [
        "search.match_found",
        "search.best_match_updated",
        "fibonacci.final_candidate_selected",
        "search.result_returned",
      ],
    },
  ]
