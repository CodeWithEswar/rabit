import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const INTERPOLATION_SEARCH_LEARNING_METADATA: AlgorithmLearningMetadata =
  {
    docArticleKeys: ["cs.algorithms.searching.interpolation-search"],
    learningObjectives: [
      "Derive and apply the linear value-estimation formula low + floor(((target - a[low]) * (high - low)) / (a[high] - a[low])).",
      "Validate target range bounds and protect against division by zero when a[low] === a[high] (equal boundaries).",
      "Distinguish O(log log n) expected behavior under uniform distributions from Θ(n) worst-case degradation on skewed arrays.",
      "Contrast any-match early return with first-occurrence leftward interval contraction on duplicate keys.",
    ],
    relatedAlgorithmIds: ["binary-search", "jump-search", "linear-search"],
    roadmapNodeIds: [
      "searching-foundations",
      "interpolation-search-estimation",
    ],
    practiceExerciseIds: [
      "interp-numerator",
      "interp-denominator",
      "interp-position",
      "interp-range-check",
      "interp-equal-boundaries",
      "interp-first-occurrence",
      "interp-skewed-distribution",
      "interp-complexity-assumption",
      "interp-probes-vs-reads",
    ],
    passiveReplayAwardsXp: false,
  }

export interface InterpolationSearchPracticeQuestion {
  id: string
  prompt: string
  choices: readonly string[]
  correctIndex: number
  explanation: string
}

export const INTERPOLATION_SEARCH_PRACTICE_QUESTIONS: readonly InterpolationSearchPracticeQuestion[] =
  [
    {
      id: "interp-position",
      prompt:
        "For array [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] with low = 0, high = 9, and target = 70, what estimated position does the formula compute?",
      choices: ["position = 4", "position = 6", "position = 7", "position = 9"],
      correctIndex: 1,
      explanation:
        "Numerator = (70 - 10) * (9 - 0) = 540, denominator = 100 - 10 = 90, so position = 0 + floor(540 / 90) = 6.",
    },
    {
      id: "interp-equal-boundaries",
      prompt:
        "Inside [7, 7, 7, 7] searching for target = 7, why does Interpolation Search skip dividing by zero and return index 0?",
      choices: [
        "After target < a[low] and target > a[high] both evaluate false, a[low] === a[high] implies target === a[low] across the constant range.",
        "It replaces the zero denominator with 1 and continues probing.",
        "It falls back to Binary Search from index 0 to 3.",
        "It clamps position to high - 1.",
      ],
      correctIndex: 0,
      explanation:
        "Because the range checks passed, a[low] <= target <= a[high] holds. When a[low] === a[high], every active element equals target, so returning low is exact and safe.",
    },
    {
      id: "interp-skewed",
      prompt:
        "Why does searching for target = 9 in [1, 2, 3, 4, 5, 6, 7, 8, 9, 1000] take 9 iterations instead of 1?",
      choices: [
        "The outlier a[9] = 1000 inflates the denominator to 999, pulling every estimated position down to low and shrinking low by only 1 per iteration.",
        "Negative offsets force high = position - 1 on every step.",
        "Duplicate elimination stops early after index 4.",
        "Interpolation Search cannot search arrays whose max exceeds 100.",
      ],
      correctIndex: 0,
      explanation:
        "A huge boundary gap breaks the linearity assumption: floor(((9 - a[low]) * (high - low)) / (1000 - a[low])) rounds down to 0 repeatedly, degrading to linear steps.",
    },
    {
      id: "interp-first-occurrence",
      prompt:
        "In [1, 2, 4, 4, 4, 4, 7, 9] with target = 4 in first-occurrence mode, what must happen when a[position] === 4 at index 3?",
      choices: [
        "Return index 3 immediately because 4 was matched.",
        "Record result = 3 and update high = position - 1 (2) to check whether an earlier 4 exists.",
        "Update low = position + 1 to find the rightmost 4.",
        "Reset low = 0 and restart from the beginning.",
      ],
      correctIndex: 1,
      explanation:
        "First-occurrence mode records result = 3 so the match is never lost, then restricts the remaining search to [low, position - 1] in case index 2 (or earlier) also holds 4.",
    },
    {
      id: "interp-probes-vs-reads",
      prompt:
        "In Fixture A ([10..100], target 70), why are Total Element Reads = 3 when Estimated-Position Probes = 1?",
      choices: [
        "Each active iteration also reads the two boundary slots a[low] and a[high] before probing a[position].",
        "Interpolation Search reads every neighbor a[position - 1] and a[position + 1].",
        "Validation reads are always included in Total Element Reads.",
        "Binary Search runs after the first probe.",
      ],
      correctIndex: 0,
      explanation:
        "Before computing position, the kernel reads a[low] and a[high] (2 boundary reads), then reads a[position] (1 position probe), totaling 3 reads.",
    },
  ]
