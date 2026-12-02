import type { ComplexityDefinition } from "../../../core/contracts"

export const FIBONACCI_SEARCH_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(log n) complete (Θ(1) search phase)",
  averageTime: "Θ(log n)",
  worstTime: "Θ(log n)",
  auxiliarySpace: "Θ(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "Fibonacci partitioning + offset contraction",
  comparisonModel: "comparison",
  assumptions: [
    "Input array must be sorted in non-decreasing numeric order; validating sortedness ahead of queries costs O(n) comparisons.",
    "Complete canonical execution generates the covering Fibonacci triple F(m) >= n via Θ(log n) iterative additions before probing, so overall best-case runtime is Θ(log n) even though the search phase can hit on probe 1 (Θ(1)).",
    "Fibonacci initialization additions are tracked separately from element reads and target value comparisons.",
  ],
  explanation:
    "Because F(m) ≈ φ^m / √5, reaching the smallest covering Fibonacci number F(m) >= n takes m = Θ(log_φ n) iterative additions. Each continuing search iteration shrinks the conceptual window index by at least 1, yielding Θ(log n) worst-case probes and Θ(1) constant auxiliary space without division.",
}
