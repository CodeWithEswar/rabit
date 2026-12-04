import type { ComplexityDefinition } from "../../../core/contracts"

export const SUFFIX_SUM_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) per cached query · Θ(n) construction & applications",
  averageTime: "Θ(n) build · Θ(1) query · Θ(n + q) multiple queries",
  worstTime: "Θ(n) unit-cost ops (BigInt product bit complexity scales with operand size)",
  auxiliarySpace: "Θ(n) suffix/two-buffer · Θ(1) optimized equilibrium/partition/product",
  stable: true,
  inPlace: false,
  adaptive: false,
  recursive: false,
  strategy: "reverse-cumulative-bidirectional-aggregation",
  comparisonModel: "non-comparison",
  assumptions: [
    "Padded inclusive S (len n+1), unpadded inclusive S (len n), and exclusive E (len n) all construct in Θ(n) time and Θ(n) extra slots.",
    "One validated query on an immutable built suffix snapshot runs in Θ(1) time and Θ(1) workspace; construction + first query together take Θ(n).",
    "Equilibrium index and contiguous two-part partition optimization reduce auxiliary workspace from Θ(n) arrays to Θ(1) using TotalSum + running left sum.",
    "Optimized Product Except Self reuses the output array for prefix products and multiplies right-to-left using Θ(1) extra scalar integer variables excluding the returned array.",
    "Because exact BigInt values grow in bit-length with element magnitudes, true bit complexity is not O(1) per multiplication for arbitrarily large inputs.",
  ],
  explanation:
    "Suffix Sum accumulates subarrays rightward toward index n-1 in reverse pass (right-to-left) to cancel unwanted trailing segments via S[L] - S[R+1], while uniting naturally with Prefix Sum for boundary identities, equilibrium pivots, minimum-difference partitions, and zero-safe Product Except Self.",
}
