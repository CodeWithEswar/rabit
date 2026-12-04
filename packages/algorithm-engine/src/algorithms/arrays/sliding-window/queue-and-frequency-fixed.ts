import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { DequeEntryView } from "../../../structures/arrays/sliding-window-state"
import { BoundedCircularDeque } from "../../../structures/queue/circular-deque"
import {
  buildSlidingWindowInvariant,
  emitSlidingWindowInit,
  emitSlidingWindowResult,
  emptySwResult,
  snapshotFreqMap,
} from "./helpers"
import type { SlidingWindowInput } from "./schema"

function toDequeViews(
  deque: BoundedCircularDeque<number>,
  values: readonly number[],
): DequeEntryView[] {
  const indices = deque.toArray()
  return indices.map((idx, pos) => ({
    index: idx,
    value: values[idx]!,
    role:
      pos === 0 ? "front" : pos === indices.length - 1 ? "back" : "middle",
  }))
}

export function* executeFirstNegativeQueue(
  parsed: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = parsed.values
  const n = a.length
  const k = parsed.windowSize
  const queue = new BoundedCircularDeque<number>(k)
  const output: Array<number | null> = []

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: "canonical",
    symbols: [],
    patternSymbols: [],
    locationKey: "window.initialize",
    detail: {
      title: `Initialize First Negative Queue (k=${k})`,
      formula: `BoundedCircularDeque(cap=${k})`,
      detail: "Maintain a bounded FIFO queue of negative indices within the active window.",
      decision: "init",
    },
  })

  for (let right = 0; right < n; right++) {
    const left = Math.max(0, right - k + 1)
    let frontPops = 0
    let expiredNote: { index: number; value: number; reason: "expired" } | null = null

    while (!queue.isEmpty() && queue.front()! < left) {
      const dropped = queue.popFront()!
      frontPops += 1
      expiredNote = { index: dropped, value: a[dropped]!, reason: "expired" }
    }

    const incoming = a[right]!
    let pushed = 0
    if (incoming < 0) {
      queue.pushBack(right)
      pushed = 1
    }

    const isComplete = right >= k - 1
    const firstNeg = isComplete
      ? queue.isEmpty()
        ? null
        : a[queue.front()!]!
      : undefined

    if (isComplete && firstNeg !== undefined) {
      output.push(firstNeg)
    }

    yield context.record({
      type: "sw.window.updated",
      locationKey: pushed > 0 ? "deque.push" : "deque.expire",
      metricDeltas: {
        reads: 1 + (isComplete && !queue.isEmpty() ? 1 : 0),
        comparisons: 1 + frontPops,
        ...(pushed + frontPops > 0 ? { queueOperations: pushed + frontPops } : {}),
        ...(isComplete ? { outputWrites: 1 } : {}),
      },
      payload: {
        phase: right < k - 1 ? "BUILDING_WINDOW" : "SLIDING",
        activeRange: { start: left, endExclusive: right + 1 },
        incomingIndex: right,
        outgoingIndex: right >= k ? right - k : null,
        windowValid: isComplete,
        dequeEntries: toDequeViews(queue, a),
        recentDequeRemoval: expiredNote,
        outputAppend: isComplete ? firstNeg : undefined,
        invariant: buildSlidingWindowInvariant({
          mode: "first-negative",
          start: left,
          endExclusive: right + 1,
          detail: "All indices stored in queue are inside [left, right] and strictly negative.",
        }),
        detail: {
          title: isComplete
            ? `Window [${left}, ${right + 1}) -> ${firstNeg === null ? "null (none)" : firstNeg}`
            : `Scan index ${right} (${incoming})`,
          formula: `queue.front = ${queue.isEmpty() ? "empty" : `[${queue.front()}]:${a[queue.front()!]}`}`,
          detail:
            incoming < 0
              ? `Enqueued negative A[${right}]=${incoming}${frontPops > 0 ? ` after expiring ${frontPops} front index` : ""}.`
              : `A[${right}]=${incoming} >= 0 (ignored).`,
          decision: isComplete ? "emit-front" : "scan",
        },
        metricsDelta: {
          elementReads: 1 + (isComplete && !queue.isEmpty() ? 1 : 0),
          dequePushes: pushed,
          dequeFrontPops: frontPops,
          peakDequeLength: queue.size(),
          ...(isComplete
            ? { evaluatedWindows: 1, outputWrites: 1, ...(right >= k ? { completeSlides: 1 } : {}) }
            : {}),
        },
      },
    })
  }

  const displayOutput = parsed.nullDisplayAsZero
    ? output.map((v) => v ?? 0)
    : output
  const result = emptySwResult("first-negative", "canonical")
  result.found = output.some((v) => v !== null)
  result.outputValues = output
  result.formula = `[${displayOutput.map((v) => (v === null ? "null" : v)).join(", ")}]`
  result.summary = `First negative per window of size ${k}: ${result.formula}.`

  yield* emitSlidingWindowResult({
    context,
    locationKey: "deque.emit-front",
    result,
    detail: {
      title: "First negative scan complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}

export function* executeDistinctCountFixed(
  parsed: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = parsed.values
  const n = a.length
  const k = parsed.windowSize
  const freq = new Map<string, number>()
  const output: number[] = []

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: "canonical",
    symbols: [],
    patternSymbols: [],
    locationKey: "window.initialize",
    detail: {
      title: `Initialize Distinct Count (k=${k})`,
      formula: `distinctCount = liveKeys(Map)`,
      detail: "Maintain exact live frequencies, deleting keys immediately when count reaches 0.",
      decision: "init",
    },
  })

  for (let right = 0; right < n; right++) {
    let mapReads = 0
    let mapWrites = 0
    let mapDeletions = 0
    let outgoingIndex: number | null = null

    if (right >= k) {
      outgoingIndex = right - k
      const outKey = String(a[outgoingIndex]!)
      const prevCount = freq.get(outKey) ?? 0
      mapReads += 1
      const nextCount = prevCount - 1
      if (nextCount <= 0) {
        freq.delete(outKey)
        mapDeletions += 1
      } else {
        freq.set(outKey, nextCount)
        mapWrites += 1
      }
    }

    const inKey = String(a[right]!)
    const prevIn = freq.get(inKey) ?? 0
    mapReads += 1
    freq.set(inKey, prevIn + 1)
    mapWrites += 1

    const left = Math.max(0, right - k + 1)
    const isComplete = right >= k - 1
    const distinct = freq.size
    if (isComplete) {
      output.push(distinct)
    }

    yield context.record({
      type: "sw.window.updated",
      locationKey: "frequency.increment",
      metricDeltas: {
        reads: outgoingIndex !== null ? 2 : 1,
        ...(isComplete ? { outputWrites: 1 } : {}),
      },
      payload: {
        phase: right < k - 1 ? "BUILDING_WINDOW" : "SLIDING",
        activeRange: { start: left, endExclusive: right + 1 },
        incomingIndex: right,
        outgoingIndex,
        windowValid: isComplete,
        frequencies: snapshotFreqMap(freq),
        outputAppend: isComplete ? distinct : undefined,
        invariant: buildSlidingWindowInvariant({
          mode: "distinct-count",
          start: left,
          endExclusive: right + 1,
          detail: `Live frequency keys (${distinct}) hold strictly positive counts with sum = ${right - left + 1}.`,
        }),
        detail: {
          title: isComplete
            ? `Window [${left}, ${right + 1}) -> ${distinct} distinct values`
            : `Insert A[${right}] = ${inKey}`,
          formula: `distinct = ${distinct}`,
          detail:
            outgoingIndex !== null
              ? `Removed outgoing A[${outgoingIndex}], inserted A[${right}]=${inKey}; live keys = ${distinct}.`
              : `Added A[${right}]=${inKey}; live keys = ${distinct}.`,
          decision: isComplete ? "emit-distinct" : "build-prefix",
        },
        metricsDelta: {
          elementReads: outgoingIndex !== null ? 2 : 1,
          mapReads,
          mapWrites,
          mapDeletions,
          peakLiveFrequencyKeys: distinct,
          ...(isComplete
            ? { evaluatedWindows: 1, outputWrites: 1, ...(right >= k ? { completeSlides: 1 } : {}) }
            : {}),
        },
      },
    })
  }

  const result = emptySwResult("distinct-count", "canonical")
  result.found = true
  result.outputValues = output
  result.formula = `[${output.join(", ")}]`
  result.summary = `Distinct counts for window size ${k}: [${output.join(", ")}].`

  yield* emitSlidingWindowResult({
    context,
    locationKey: "window.evaluate",
    result,
    detail: {
      title: "Distinct element count complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}

export function* executeMonotonicDequeExtrema(
  parsed: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const a = parsed.values
  const n = a.length
  const k = parsed.windowSize
  const isMin = parsed.mode === "sliding-minimum"
  const deque = new BoundedCircularDeque<number>(k)
  const output: number[] = []

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: "canonical",
    symbols: [],
    patternSymbols: [],
    locationKey: "window.initialize",
    detail: {
      title: isMin
        ? `Initialize Sliding Window Minimum (k=${k})`
        : `Initialize Sliding Window Maximum (k=${k})`,
      formula: `BoundedCircularDeque(cap=${k})`,
      detail: isMin
        ? "Maintain strictly increasing candidate values from front to back (discarding >= incoming)."
        : "Maintain strictly decreasing candidate values from front to back (discarding <= incoming).",
      decision: "init",
    },
  })

  for (let right = 0; right < n; right++) {
    const left = Math.max(0, right - k + 1)
    let frontPops = 0
    let backPops = 0
    let dominanceComps = 0
    let reads = 1 // incoming A[right]
    let removalNote: { index: number; value: number; reason: "expired" | "dominated" } | null = null

    while (!deque.isEmpty() && deque.front()! < left) {
      const expired = deque.popFront()!
      frontPops += 1
      removalNote = { index: expired, value: a[expired]!, reason: "expired" }
    }

    const incoming = a[right]!
    while (!deque.isEmpty()) {
      const backIdx = deque.back()!
      const backVal = a[backIdx]!
      reads += 1
      dominanceComps += 1
      const dominated = isMin ? backVal >= incoming : backVal <= incoming
      if (!dominated) break
      deque.popBack()
      backPops += 1
      removalNote = { index: backIdx, value: backVal, reason: "dominated" }
    }

    deque.pushBack(right)
    const isComplete = right >= k - 1
    let emitted: number | undefined
    if (isComplete) {
      emitted = a[deque.front()!]!
      reads += 1
      output.push(emitted)
    }

    yield context.record({
      type: "sw.window.updated",
      locationKey: backPops > 0 ? "deque.pop-back" : "deque.push",
      metricDeltas: {
        reads,
        comparisons: dominanceComps + frontPops,
        queueOperations: 1 + frontPops + backPops,
        ...(isComplete ? { outputWrites: 1 } : {}),
      },
      payload: {
        phase: right < k - 1 ? "BUILDING_WINDOW" : "SLIDING",
        activeRange: { start: left, endExclusive: right + 1 },
        incomingIndex: right,
        outgoingIndex: right >= k ? right - k : null,
        windowValid: isComplete,
        dequeEntries: toDequeViews(deque, a),
        recentDequeRemoval: removalNote,
        outputAppend: emitted,
        invariant: buildSlidingWindowInvariant({
          mode: parsed.mode,
          start: left,
          endExclusive: right + 1,
          detail: `Deque holds increasing indices within [${left}, ${right}] and strictly ${isMin ? "increasing" : "decreasing"} values.`,
        }),
        detail: {
          title: isComplete
            ? `Window [${left}, ${right + 1}) -> ${isMin ? "min" : "max"} = ${emitted}`
            : `Pushed [${right}]:${incoming}`,
          formula: `front = [${deque.front()}]:${a[deque.front()!]}`,
          detail: `Expired ${frontPops} front index; popped ${backPops} dominated back candidates; pushed [${right}]=${incoming}.`,
          decision: isComplete ? "emit-extremum" : "push-candidate",
        },
        metricsDelta: {
          elementReads: reads,
          dequePushes: 1,
          dequeFrontPops: frontPops,
          dequeBackPops: backPops,
          dominanceComparisons: dominanceComps,
          peakDequeLength: deque.size(),
          ...(isComplete
            ? { evaluatedWindows: 1, outputWrites: 1, ...(right >= k ? { completeSlides: 1 } : {}) }
            : {}),
        },
      },
    })
  }

  const result = emptySwResult(parsed.mode, "canonical")
  result.found = true
  result.outputValues = output
  result.formula = `[${output.join(", ")}]`
  result.summary = `Sliding window ${isMin ? "minimums" : "maximums"} (k=${k}): [${output.join(", ")}].`

  yield* emitSlidingWindowResult({
    context,
    locationKey: "deque.emit-front",
    result,
    detail: {
      title: `Sliding window ${isMin ? "minimum" : "maximum"} complete`,
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}
