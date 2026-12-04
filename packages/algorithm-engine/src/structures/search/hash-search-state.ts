export type HashCollisionStrategy = "separate-chaining" | "linear-probing"

export type HashSearchPhase =
  | "ready"
  | "building"
  | "lookup"
  | "completed"

export interface HashBucketEntry {
  sourceIndex: number
  key: number
  hash: number
}

export type HashBucketVisualStatus =
  | "idle"
  | "inserting"
  | "active"
  | "collision"
  | "match"
  | "miss"

export interface HashBucketSlot {
  bucketIndex: number
  entries: HashBucketEntry[]
  status: HashBucketVisualStatus
}

export interface HashProbeHistoryEntry {
  id: string
  stepIndex: number
  phase: "build" | "lookup"
  key: number
  hash: number
  bucketIndex: number
  collisionCount: number
  summary: string
  detail: string
}

export interface HashSearchResult {
  found: boolean
  index: number
  bucketIndex: number | null
  strategy: HashCollisionStrategy
  collisions: number
}

export interface HashSearchVisualizationState {
  target: number
  strategy: HashCollisionStrategy
  capacity: number
  n: number
  loadFactor: number
  phase: HashSearchPhase
  buckets: HashBucketSlot[]
  activeInputIndex: number | null
  activeBucketIndex: number | null
  activeChainIndex: number | null
  targetHash: number | null
  inspectedBuckets: number[]
  inspectedInputIndices: number[]
  buildStats: {
    insertions: number
    hashEvaluations: number
    collisions: number
  }
  lookupStats: {
    hashEvaluations: number
    bucketInspections: number
    comparisons: number
    collisions: number
  }
  result: HashSearchResult | null
  history: HashProbeHistoryEntry[]
}
