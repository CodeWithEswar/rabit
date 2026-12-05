import type { ComplexityDefinition } from "../../../core/contracts"

export const LINKED_LIST_TRAVERSAL_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) (empty / first-occurrence match / bounded k=0)",
  averageTime: "Θ(n) full scan · (n+1)/2 expected visits on uniform hit",
  worstTime: "Θ(n + 1)",
  auxiliarySpace: "Θ(1)",
  stable: true,
  inPlace: true,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "pointer-following-sequential-traversal",
  comparisonModel: "non-comparison",
  assumptions: [
    "Pre-validated topology guarantees finite linear termination or single complete circular cycle.",
    "Node storage (Θ(n) nodes) already exists prior to traversal; scalar traversal allocates Θ(1) workspace.",
    "Backward O(1) entry assumes maintained tail metadata; without tail, locating tail adds Θ(n) work.",
    "Expected successful search cost (n+1)/2 assumes a uniformly distributed target position over {0..n-1}.",
    "Topology validation with a visited set requires Θ(n+1) time and O(n) storage separately from the kernel.",
    "Visualization UI history/traces and array-collecting modes are external output/trace storage, not kernel auxiliary space.",
  ],
  explanation:
    "Following node.next or node.prev pointers across n reachable nodes executes n node lookups, n reference reads (or v - 1 when bounded limit k reaches v, or p when first-occurrence hits at zero-based step p), and Θ(1) scalar pointer workspace.",
}
