import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { assertSafePrefixInteger } from "./schema"
import { buildExclusivePrefixWithTrace } from "./exclusive"

function serializeSortedMap(map: ReadonlyMap<number, number>): [number, number][] {
  return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
}

/**
 * Optimized single-pass prefix sum + hash-map subarray counting (Section 35 canonical).
 * Initializes freq[0] = 1, performs lookup before inserting current prefix, handles negative keys.
 */
export function* executeOptimizedSubarrayCountWithTrace(params: {
  values: readonly number[]
  targetK: number
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, { count: number; entries: [number, number][] }, undefined> {
  const { values, targetK, context } = params
  const frequency = new Map<number, number>()
  const indexHistoryByPrefix = new Map<number, number[]>()

  frequency.set(0, 1)
  indexHistoryByPrefix.set(0, [-1])

  yield context.record({
    type: "frequency.updated",
    locationKey: "subarray.initialize-map",
    metricDeltas: {
      frequencyWrites: 1,
      distinctPrefixKeys: 1,
    },
    payload: {
      inputIndex: -1,
      key: 0,
      newCount: 1,
      entries: serializeSortedMap(frequency),
      frequencyWritesDelta: 1,
      frequencyIncrementsDelta: 0,
    },
  })

  let running = 0
  let count = 0

  for (let i = 0; i < values.length; i++) {
    const val = values[i]!
    running = assertSafePrefixInteger(running + val, `running prefix at index ${i}`)
    const required = assertSafePrefixInteger(
      running - targetK,
      `required prefix at index ${i}`,
    )

    yield context.record({
      type: "subarray.required-prefix.computed",
      locationKey: "subarray.update-prefix",
      metricDeltas: {
        reads: 1,
        inputReads: 1,
        additions: 1,
        subtractions: 1,
      },
      payload: {
        inputIndex: i,
        inputValue: val,
        runningPrefix: running,
        targetK,
        requiredPrefix: required,
        inputReadsDelta: 1,
        runningAdditionsDelta: 1,
        requiredSubtractionsDelta: 1,
      },
    })

    const found = frequency.get(required) ?? 0
    yield context.record({
      type: "frequency.lookup.completed",
      locationKey: "subarray.lookup",
      metricDeltas: {
        frequencyMatchLookups: 1,
      },
      payload: {
        inputIndex: i,
        runningPrefix: running,
        requiredPrefix: required,
        key: required,
        countFound: found,
        formula: `freq.get(${running} - (${targetK}) = ${required})`,
        matchLookupsDelta: 1,
        updateLookupsDelta: 0,
      },
    })

    count = assertSafePrefixInteger(count + found, `match count at index ${i}`)
    const matchedStarts = indexHistoryByPrefix.get(required) ?? []
    const newRanges: [number, number][] = matchedStarts
      .slice(0, 16)
      .map((prevIdx) => [prevIdx + 1, i])

    yield context.record({
      type: "subarray.matches.added",
      locationKey: "subarray.add-matches",
      metricDeltas: {
        additions: 1,
        matchesCounted: found,
      },
      payload: {
        matchesAdded: found,
        totalMatches: count,
        resultAdditionsDelta: 1,
        quadraticCandidatesDelta: 0,
        row: {
          index: i,
          value: val,
          prefix: running,
          required,
          matchesAdded: found,
          totalMatches: count,
        },
        newRanges,
      },
    })

    const prevSelf = frequency.get(running) ?? 0
    const isNewKey = !frequency.has(running)
    yield context.record({
      type: "frequency.lookup.completed",
      locationKey: "subarray.update-frequency",
      metricDeltas: {
        frequencyUpdateLookups: 1,
      },
      payload: {
        inputIndex: i,
        runningPrefix: running,
        requiredPrefix: required,
        key: running,
        countFound: prevSelf,
        formula: `freq.get(${running})`,
        matchLookupsDelta: 0,
        updateLookupsDelta: 1,
      },
    })

    const nextSelf = prevSelf + 1
    frequency.set(running, nextSelf)
    const list = indexHistoryByPrefix.get(running) ?? []
    list.push(i)
    indexHistoryByPrefix.set(running, list)

    yield context.record({
      type: "frequency.updated",
      locationKey: "subarray.update-frequency",
      metricDeltas: {
        frequencyWrites: 1,
        frequencyIncrements: 1,
        distinctPrefixKeys: isNewKey ? 1 : 0,
      },
      payload: {
        inputIndex: i,
        key: running,
        newCount: nextSelf,
        entries: serializeSortedMap(frequency),
        frequencyWritesDelta: 1,
        frequencyIncrementsDelta: 1,
      },
    })
  }

  return { count, entries: serializeSortedMap(frequency) }
}

/**
 * Quadratic prefix enumeration oracle checking all n(n+1)/2 nonempty intervals.
 */
export function* executeQuadraticSubarrayCountWithTrace(params: {
  values: readonly number[]
  targetK: number
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, { count: number; prefix: number[] }, undefined> {
  const { values, targetK, context } = params
  const prefix = yield* buildExclusivePrefixWithTrace(values, context)
  let count = 0

  for (let left = 0; left < values.length; left++) {
    for (let right = left; right < values.length; right++) {
      const rightVal = prefix[right + 1]!
      const leftVal = prefix[left]!
      const sum = assertSafePrefixInteger(
        rightVal - leftVal,
        `quadratic interval [${left}, ${right}]`,
      )
      const matched = sum === targetK ? 1 : 0
      if (matched === 1) {
        count += 1
      }
      yield context.record({
        type: "subarray.matches.added",
        locationKey: "subarray.lookup",
        metricDeltas: {
          reads: 2,
          prefixReads: 2,
          subtractions: 1,
          comparisons: 1,
          matchesCounted: matched,
        },
        payload: {
          matchesAdded: matched,
          totalMatches: count,
          resultAdditionsDelta: matched,
          quadraticCandidatesDelta: 1,
          quadraticRange: [left, right],
          newRanges: matched === 1 ? [[left, right]] : [],
        },
      })
    }
  }

  return { count, prefix }
}
