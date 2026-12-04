import type { ComplexityDefinition } from "../../../core/contracts"

export const HASH_SEARCH_COMPLEXITY: ComplexityDefinition = {
  bestTime: "Θ(1) lookup",
  averageTime: "Θ(1 + α) expected lookup",
  worstTime: "Θ(n) lookup under total collision",
  auxiliarySpace: "Θ(n + m) table storage",
  stable: true,
  inPlace: false,
  adaptive: false,
  online: false,
  recursive: false,
  strategy: "hash-table-lookup",
  comparisonModel: "non-comparison",
  assumptions: [
    "Lookup complexity assumes the hash table of capacity m with n stored entries is already constructed; construction itself takes Θ(n) expected insertions (O(n²) worst case under adversarial collisions).",
    "Expected Θ(1 + α) lookup time, where load factor α = n / m, relies on simple uniform hashing distributing keys across buckets evenly.",
    "Building a hash table solely for a single one-off query costs Θ(n) total work; Hash-based Search excels when amortizing construction across repeated exact-match lookups.",
  ],
  explanation:
    "Hash-based Search maps keys through h(k) = ((k mod m) + m) mod m into buckets of capacity m. With load factor α = n / m bounded by O(1) and a well-distributed hash function, individual exact-match lookup inspects Θ(1 + α) expected entries, while pathological collisions degrade lookup to Θ(n). Working table storage consumes Θ(n + m) auxiliary space.",
}
