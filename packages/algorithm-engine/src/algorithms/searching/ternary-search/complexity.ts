import type { ComplexityDefinition } from "../../../core/contracts"

export const TERNARY_SEARCH_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1)",
  averageTime: "Θ(log n)",
  worstTime: "Θ(log n)",
  auxiliarySpace: "Θ(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "three-way-partitioning",
  comparisonModel: "comparison",
  assumptions: [
    "Requires a non-decreasing sorted random-access array (upfront validation costs O(n) comparisons).",
    "Average-case analysis assumes uniformly distributed successful target positions across distinct elements.",
    "Ordinary nonmatching any-match steps satisfy T(n) = T(n/3 + O(1)) + Θ(1) = Θ(log_3 n) = Θ(log n), with up to 4 value comparisons per iteration.",
    "First-occurrence mode handles second-midpoint matches by retaining indices [low, mid2 - 1] (roughly 2n/3 elements), preserving T(n) <= T(2n/3 + O(1)) + Θ(1) = Θ(log n) iteratively in Θ(1) auxiliary space.",
  ],
  explanation:
    "Each nonmatching iteration inspects mid1 = low + floor((high - low) / 3) and mid2 = high - floor((high - low) / 3) to eliminate roughly two-thirds of candidates (or up to roughly one-third when continuing leftward on a second-midpoint match in first-occurrence mode). Since no recursion stack is used, auxiliary space is Θ(1).",
}
