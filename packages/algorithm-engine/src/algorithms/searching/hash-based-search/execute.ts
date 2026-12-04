import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  HashBucketEntry,
  HashCollisionStrategy,
} from "../../../structures/search/hash-search-state"
import {
  normalizeHashSearchStrategy,
  resolveHashTableCapacity,
  type HashSearchInput,
} from "./schema"

export function computeModuloBucketHash(key: number, capacity: number): number {
  return ((key % capacity) + capacity) % capacity
}

export function hashSearchCanonical(
  values: readonly number[],
  target: number,
  strategy: HashCollisionStrategy = "separate-chaining",
  requestedCapacity?: number,
): number {
  const capacity = resolveHashTableCapacity(values.length, strategy, requestedCapacity)
  if (values.length === 0) return -1

  if (strategy === "separate-chaining") {
    const buckets: HashBucketEntry[][] = Array.from({ length: capacity }, () => [])
    for (let i = 0; i < values.length; i++) {
      const key = values[i]!
      const hash = computeModuloBucketHash(key, capacity)
      buckets[hash]!.push({ sourceIndex: i, key, hash })
    }
    const targetBucket = computeModuloBucketHash(target, capacity)
    for (const entry of buckets[targetBucket]!) {
      if (entry.key === target) {
        return entry.sourceIndex
      }
    }
    return -1
  }

  const slots: (HashBucketEntry | null)[] = Array.from(
    { length: capacity },
    () => null,
  )
  for (let i = 0; i < values.length; i++) {
    const key = values[i]!
    const hash = computeModuloBucketHash(key, capacity)
    let probe = hash
    while (slots[probe] !== null) {
      probe = (probe + 1) % capacity
    }
    slots[probe] = { sourceIndex: i, key, hash }
  }
  const base = computeModuloBucketHash(target, capacity)
  for (let step = 0; step < capacity; step++) {
    const probe = (base + step) % capacity
    const entry = slots[probe]
    if (!entry) return -1
    if (entry.key === target) return entry.sourceIndex
  }
  return -1
}

export function* executeHashSearch(
  input: HashSearchInput,
  context: ExecutionContextInterface<ExecutionEvent>,
  variant?: string,
): Generator<ExecutionEvent, void, void> {
  const values = [...input.values]
  const n = values.length
  const target = input.target
  const strategy = normalizeHashSearchStrategy(variant ?? input.mode)
  const capacity = resolveHashTableCapacity(n, strategy, input.capacity)
  const loadFactor = capacity > 0 ? Number((n / capacity).toFixed(2)) : 0

  yield context.record({
    type: "execution.started",
    payload: {
      inputSummary:
        n <= 12
          ? `[${values.join(", ")}] target=${target} (${strategy}, m=${capacity})`
          : `${n} keys, target=${target} (${strategy}, m=${capacity})`,
      elementCount: n,
    },
    locationKey: "init_table",
  })

  yield context.record({
    type: "hash.table_initialized",
    payload: {
      capacity,
      elementCount: n,
      strategy,
    },
    metricDeltas: {
      tableCapacity: capacity,
      auxiliaryStorageUnits: capacity + n,
    },
    locationKey: "init_table",
  })

  const buckets: HashBucketEntry[][] = Array.from({ length: capacity }, () => [])
  const openSlots: (HashBucketEntry | null)[] = Array.from(
    { length: capacity },
    () => null,
  )

  for (let i = 0; i < n; i++) {
    context.checkCancelled()
    const key = values[i]!
    const hash = computeModuloBucketHash(key, capacity)
    let bucketIndex = hash
    let collisions = 0

    if (strategy === "separate-chaining") {
      collisions = buckets[hash]!.length > 0 ? 1 : 0
      buckets[hash]!.push({ sourceIndex: i, key, hash })
    } else {
      while (openSlots[bucketIndex] !== null) {
        collisions += 1
        bucketIndex = (bucketIndex + 1) % capacity
      }
      openSlots[bucketIndex] = { sourceIndex: i, key, hash }
    }

    yield context.record({
      type: "hash.entry_inserted",
      payload: {
        sourceIndex: i,
        key,
        hash,
        bucketIndex,
        collisionCount: collisions,
      },
      metricDeltas: {
        reads: 1,
        hashEvaluations: 1,
        tableInsertions: 1,
        collisionProbes: collisions,
      },
      explanation: {
        key: "hash.entry_inserted",
        summary:
          collisions > 0
            ? `Build phase: a[${i}] = ${key} hashed to ${hash}, resolved ${collisions} collision step(s) -> bucket ${bucketIndex}.`
            : `Build phase: a[${i}] = ${key} hashed cleanly into bucket ${bucketIndex}.`,
      },
      locationKey: "insert_loop",
    })
  }

  const targetHash = computeModuloBucketHash(target, capacity)
  yield context.record({
    type: "hash.lookup_started",
    payload: {
      target,
      hash: targetHash,
      capacity,
      loadFactor,
    },
    metricDeltas: {
      hashEvaluations: 1,
    },
    locationKey: "lookup_hash",
  })

  let resultIndex = -1
  let resultBucket: number | null = null
  let lookupCollisions = 0

  if (strategy === "separate-chaining") {
    const chain = buckets[targetHash]!
    if (chain.length === 0) {
      yield context.record({
        type: "hash.bucket_probed",
        payload: {
          bucketIndex: targetHash,
          slotKey: null,
          sourceIndex: null,
          stepCollision: false,
          matched: false,
        },
        metricDeltas: { bucketInspections: 1 },
        locationKey: "probe_bucket",
      })
    } else {
      for (let pos = 0; pos < chain.length; pos++) {
        context.checkCancelled()
        const entry = chain[pos]!
        const matched = entry.key === target
        const stepCollision = !matched
        if (stepCollision) lookupCollisions += 1

        yield context.record({
          type: "hash.bucket_probed",
          payload: {
            bucketIndex: targetHash,
            slotKey: entry.key,
            sourceIndex: entry.sourceIndex,
            stepCollision,
            matched,
          },
          metricDeltas: {
            bucketInspections: pos === 0 ? 1 : 0,
            reads: 1,
            comparisons: 1,
            equalityComparisons: 1,
            collisionProbes: stepCollision ? 1 : 0,
          },
          locationKey: matched ? "return_match" : "check_match",
        })

        if (matched) {
          resultIndex = entry.sourceIndex
          resultBucket = targetHash
          break
        }
      }
    }
  } else {
    for (let step = 0; step < capacity; step++) {
      context.checkCancelled()
      const probe = (targetHash + step) % capacity
      const entry = openSlots[probe]
      if (!entry) {
        yield context.record({
          type: "hash.bucket_probed",
          payload: {
            bucketIndex: probe,
            slotKey: null,
            sourceIndex: null,
            stepCollision: false,
            matched: false,
          },
          metricDeltas: { bucketInspections: 1 },
          locationKey: "probe_bucket",
        })
        break
      }

      const matched = entry.key === target
      const stepCollision = !matched
      if (stepCollision) lookupCollisions += 1

      yield context.record({
        type: "hash.bucket_probed",
        payload: {
          bucketIndex: probe,
          slotKey: entry.key,
          sourceIndex: entry.sourceIndex,
          stepCollision,
          matched,
        },
        metricDeltas: {
          bucketInspections: 1,
          reads: 1,
          comparisons: 1,
          equalityComparisons: 1,
          collisionProbes: stepCollision ? 1 : 0,
        },
        locationKey: matched ? "return_match" : "check_match",
      })

      if (matched) {
        resultIndex = entry.sourceIndex
        resultBucket = probe
        break
      }
    }
  }

  const found = resultIndex >= 0
  if (found) {
    yield context.record({
      type: "search.match_found",
      payload: {
        index: resultIndex,
        value: values[resultIndex]!,
        target,
        mode: strategy,
      },
      metricDeltas: { matchesFound: 1, earlyExit: 1, resultWrites: 1 },
      locationKey: "return_match",
    })
  } else {
    yield context.record({
      type: "search.range_exhausted",
      payload: {
        mode: strategy,
        visitedCount: n,
        matchCount: 0,
      },
      locationKey: "return_miss",
    })
  }

  yield context.record({
    type: "hash.lookup_completed",
    payload: {
      found,
      resultIndex,
      bucketIndex: resultBucket ?? targetHash,
      totalCollisions: lookupCollisions,
    },
    locationKey: found ? "return_match" : "return_miss",
  })

  yield context.record({
    type: "search.result_returned",
    payload: {
      mode: strategy,
      target,
      result: {
        found,
        index: resultIndex,
        bucketIndex: resultBucket ?? targetHash,
        strategy,
        collisions: lookupCollisions,
      },
      comparisons: lookupCollisions + (found ? 1 : 0),
    },
    locationKey: found ? "return_match" : "return_miss",
  })

  yield context.record({
    type: "execution.completed",
    payload: {
      summary: found
        ? `Found target ${target} at original index ${resultIndex} via bucket ${resultBucket}.`
        : `Target ${target} not present in hash table (-1).`,
      completedIndices: found ? [resultIndex] : [],
    },
    locationKey: found ? "return_match" : "return_miss",
  })
}
