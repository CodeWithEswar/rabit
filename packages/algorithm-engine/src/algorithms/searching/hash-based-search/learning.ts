import type { AlgorithmLearningMetadata } from "../../../core/contracts"

export const HASH_SEARCH_LEARNING_METADATA: AlgorithmLearningMetadata = {
  docArticleKeys: ["cs.algorithms.searching.hash-based-search"],
  learningObjectives: [
    "Map integer keys safely into modulo buckets ((k % m) + m) % m across negative and positive values.",
    "Distinguish O(n) hash table construction from Θ(1 + α) expected exact-match lookup.",
    "Resolve hash collisions deterministically via separate chaining and linear probing while preserving earliest source indices.",
    "Analyze load factor α = n / m and explain why pathological collisions degrade lookup to Θ(n).",
  ],
  relatedAlgorithmIds: [
    "linear-search",
    "binary-search",
    "interpolation-search",
    "jump-search",
  ],
  roadmapNodeIds: ["searching-foundations", "hash-based-search-lookup"],
  practiceExerciseIds: [
    "hs-bucket-mapping",
    "hs-load-factor",
    "hs-chaining-vs-probing",
    "hs-build-vs-lookup",
  ],
  passiveReplayAwardsXp: false,
}
