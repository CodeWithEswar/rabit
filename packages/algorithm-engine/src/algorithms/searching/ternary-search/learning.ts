import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const TERNARY_SEARCH_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.searching.ternary-search"],
  learningObjectives: [
    "Calculate safe inclusive dual midpoints third = floor((high - low) / 3), mid1 = low + third, mid2 = high - third without bitwise shifts.",
    "Partition candidate intervals cleanly into left [low, mid1 - 1], middle [mid1 + 1, mid2 - 1], and right [mid2 + 1, high], excluding both midpoints.",
    "Handle coinciding midpoints (mid1 === mid2) without duplicate array reads and execute logarithmic first-occurrence narrowing without linear scanning.",
    "Compare Binary Search vs Ternary Search across actual reads, value comparisons, iterations, and logarithmic recurrence bases.",
  ],
  relatedAlgorithmIds: [
    "binary-search",
    "fibonacci-search",
    "exponential-search",
    "interpolation-search",
    "jump-search",
    "linear-search",
  ],
  roadmapNodeIds: ["searching-foundations", "ternary-search-partitioning"],
  practiceExerciseIds: [
    "ts-midpoints",
    "ts-right-boundary",
    "ts-complexity",
    "ts-vs-binary",
  ],
  passiveReplayAwardsXp: false,
}

export interface TernaryWalkthroughStage {
  id: string
  title: string
  summary: string
  eventTypes: readonly string[]
}

export const TERNARY_SEARCH_WALKTHROUGH_STAGES: readonly TernaryWalkthroughStage[] =
  [
    {
      id: "calculate-midpoints",
      title: "Calculate dual midpoints",
      summary:
        "For [0, 9]: third = floor(9 / 3) = 3 gives mid1 = 3 and mid2 = 6.",
      eventTypes: [
        "ternary.iteration_started",
        "ternary.third_calculated",
        "ternary.midpoints_calculated",
      ],
    },
    {
      id: "probe-both-midpoints",
      title: "Compare M1 then distinct M2",
      summary:
        "Inspect a[3] = 40 (!== 80), then a[6] = 70 (!== 80), then evaluate ordering predicates.",
      eventTypes: [
        "ternary.first_probe_selected",
        "ternary.second_probe_selected",
        "element.read",
        "element.compare",
      ],
    },
    {
      id: "select-right-partition",
      title: "Eliminate prefix & narrow right",
      summary:
        "Since 80 > 70, set low = mid2 + 1 = 7, keep high = 9, and eliminate [0..6].",
      eventTypes: [
        "ternary.partition_selected",
        "search.range_eliminated",
        "search.boundaries_updated",
      ],
    },
    {
      id: "second-iteration-match",
      title: "Second iteration matches M1 cleanly",
      summary:
        "For [7, 9]: third = 0, mid1 = 7, mid2 = 9. Reading a[7] = 80 matches immediately without reading mid2.",
      eventTypes: [
        "search.match_found",
        "search.best_match_updated",
        "search.result_returned",
      ],
    },
  ] as const
