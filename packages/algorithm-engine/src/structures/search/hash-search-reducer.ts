import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  HashBucketSlot,
  HashCollisionStrategy,
  HashSearchResult,
  HashSearchVisualizationState,
} from "./hash-search-state"

export function computeDefaultHashCapacity(n: number): number {
  if (n <= 0) return 7
  const minCapacity = Math.max(7, Math.ceil(n * 1.25))
  for (let candidate = minCapacity; candidate <= 199; candidate++) {
    let prime = true
    for (let d = 2; d * d <= candidate; d++) {
      if (candidate % d === 0) {
        prime = false
        break
      }
    }
    if (prime) return candidate
  }
  return minCapacity
}

export function createEmptyBuckets(capacity: number): HashBucketSlot[] {
  return Array.from({ length: capacity }, (_, bucketIndex) => ({
    bucketIndex,
    entries: [],
    status: "idle",
  }))
}

export function createInitialHashSearchState(params: {
  target: number
  strategy: HashCollisionStrategy
  arrayLength: number
  capacity?: number
}): HashSearchVisualizationState {
  const capacity = params.capacity ?? computeDefaultHashCapacity(params.arrayLength)
  return {
    target: params.target,
    strategy: params.strategy,
    capacity,
    n: params.arrayLength,
    loadFactor: capacity > 0 ? Number((params.arrayLength / capacity).toFixed(2)) : 0,
    phase: "ready",
    buckets: createEmptyBuckets(capacity),
    activeInputIndex: null,
    activeBucketIndex: null,
    activeChainIndex: null,
    targetHash: null,
    inspectedBuckets: [],
    inspectedInputIndices: [],
    buildStats: {
      insertions: 0,
      hashEvaluations: 0,
      collisions: 0,
    },
    lookupStats: {
      hashEvaluations: 0,
      bucketInspections: 0,
      comparisons: 0,
      collisions: 0,
    },
    result: null,
    history: [],
  }
}

export function cloneHashSearchState(
  state: HashSearchVisualizationState | null,
): HashSearchVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    buckets: state.buckets.map((bucket) => ({
      ...bucket,
      entries: bucket.entries.map((entry) => ({ ...entry })),
    })),
    inspectedBuckets: [...state.inspectedBuckets],
    inspectedInputIndices: [...state.inspectedInputIndices],
    buildStats: { ...state.buildStats },
    lookupStats: { ...state.lookupStats },
    result: state.result ? { ...state.result } : null,
    history: state.history.map((h) => ({ ...h })),
  }
}

function setVariable(
  next: UniversalVisualizationState,
  name: string,
  value: number | string | null,
  valueType: "number" | "string" | "null",
) {
  const prev = next.variables[name]
  next.variables[name] = {
    name,
    value,
    valueType,
    scope: "local",
    previousValue: prev?.value,
    changedAtStep: prev?.value !== value ? 1 : prev?.changedAtStep,
  }
}

function resetBucketStatuses(buckets: HashBucketSlot[]): void {
  for (const b of buckets) {
    if (b.status !== "match") {
      b.status = "idle"
    }
  }
}

export function reduceHashSearchEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const state = next.hashSearchState
  if (!state) return false

  switch (event.type) {
    case "hash.table_initialized": {
      state.capacity = event.payload.capacity
      state.n = event.payload.elementCount
      state.strategy = event.payload.strategy
      state.loadFactor =
        event.payload.capacity > 0
          ? Number((event.payload.elementCount / event.payload.capacity).toFixed(2))
          : 0
      state.phase = "building"
      state.buckets = createEmptyBuckets(event.payload.capacity)
      setVariable(next, "capacity", event.payload.capacity, "number")
      setVariable(next, "loadFactor", state.loadFactor, "number")
      setVariable(next, "strategy", event.payload.strategy, "string")
      return true
    }

    case "hash.entry_inserted": {
      const { sourceIndex, key, hash, bucketIndex, collisionCount } =
        event.payload
      resetBucketStatuses(state.buckets)
      const slot = state.buckets[bucketIndex]
      if (slot) {
        slot.entries.push({ sourceIndex, key, hash })
        slot.status = collisionCount > 0 ? "collision" : "inserting"
      }
      state.phase = "building"
      state.activeInputIndex = sourceIndex
      state.activeBucketIndex = bucketIndex
      state.buildStats.insertions += 1
      state.buildStats.hashEvaluations += 1
      state.buildStats.collisions += collisionCount
      next.activeIndices = [sourceIndex]
      next.readingIndex = sourceIndex
      state.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        phase: "build",
        key,
        hash,
        bucketIndex,
        collisionCount,
        summary: event.explanation.summary,
        detail: `insert a[${sourceIndex}]=${key} -> h(${key})=${hash}, slot ${bucketIndex}`,
      })
      setVariable(next, "insertKey", key, "number")
      setVariable(next, "bucket", bucketIndex, "number")
      return true
    }

    case "hash.lookup_started": {
      resetBucketStatuses(state.buckets)
      state.phase = "lookup"
      state.activeInputIndex = null
      state.target = event.payload.target
      state.targetHash = event.payload.hash
      state.activeBucketIndex = event.payload.hash
      state.lookupStats.hashEvaluations += 1
      next.readingIndex = null
      next.activeIndices = []
      const bucket = state.buckets[event.payload.hash]
      if (bucket) {
        bucket.status = "active"
      }
      setVariable(next, "targetHash", event.payload.hash, "number")
      return true
    }

    case "hash.bucket_probed": {
      const { bucketIndex, slotKey, sourceIndex, stepCollision, matched } =
        event.payload
      resetBucketStatuses(state.buckets)
      const bucket = state.buckets[bucketIndex]
      if (bucket) {
        bucket.status = matched ? "match" : stepCollision ? "collision" : "active"
      }
      state.activeBucketIndex = bucketIndex
      if (!state.inspectedBuckets.includes(bucketIndex)) {
        state.inspectedBuckets.push(bucketIndex)
      }
      if (sourceIndex !== null && !state.inspectedInputIndices.includes(sourceIndex)) {
        state.inspectedInputIndices.push(sourceIndex)
      }
      state.lookupStats.bucketInspections += 1
      if (slotKey !== null) {
        state.lookupStats.comparisons += 1
      }
      if (stepCollision) {
        state.lookupStats.collisions += 1
      }
      state.activeInputIndex = sourceIndex
      next.readingIndex = sourceIndex
      next.activeIndices = sourceIndex !== null ? [sourceIndex] : []
      state.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        phase: "lookup",
        key: state.target,
        hash: state.targetHash ?? bucketIndex,
        bucketIndex,
        collisionCount: stepCollision ? 1 : 0,
        summary: event.explanation.summary,
        detail:
          slotKey === null
            ? `bucket ${bucketIndex} empty -> miss`
            : `bucket ${bucketIndex}: a[${sourceIndex}]=${slotKey} vs ${state.target}`,
      })
      setVariable(next, "probeBucket", bucketIndex, "number")
      setVariable(
        next,
        "probeKey",
        slotKey === null ? null : slotKey,
        slotKey === null ? "null" : "number",
      )
      return true
    }

    case "hash.lookup_completed": {
      const { found, resultIndex, bucketIndex, totalCollisions } = event.payload
      state.phase = "completed"
      const result: HashSearchResult = {
        found,
        index: resultIndex,
        bucketIndex,
        strategy: state.strategy,
        collisions: totalCollisions,
      }
      state.result = result
      if (!found && bucketIndex !== null && state.buckets[bucketIndex]) {
        state.buckets[bucketIndex].status = "miss"
      }
      if (found && resultIndex >= 0) {
        next.completedIndices = [resultIndex]
        next.activeIndices = [resultIndex]
      } else {
        next.completedIndices = []
        next.activeIndices = []
      }
      setVariable(next, "resultIndex", resultIndex, "number")
      return true
    }

    default:
      return false
  }
}

export function syncHashSearchSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  const state = next.hashSearchState
  if (!state) return
  if (event.type === "search.match_found") {
    next.completedIndices = [event.payload.index]
  }
}
