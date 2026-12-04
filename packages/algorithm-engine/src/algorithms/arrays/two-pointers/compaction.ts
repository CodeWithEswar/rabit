import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  emitExplicitSortPreprocessingIfNeeded,
  emitTwoPointersInit,
  emitTwoPointersResult,
  emptyResultBase,
} from "./helpers"
import { buildTwoPointersInvariant } from "./invariants"
import type { TwoPointersInput } from "./schema"

export function* executeRemoveDuplicates(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const n = parsed.values.length
  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      write: n > 0 ? 0 : null,
      read: n > 1 ? 1 : n > 0 ? 0 : null,
    },
    detail: {
      title: "Initialize Sorted Deduplication",
      formula: n > 0 ? `write = 0, read = ${n > 1 ? 1 : 0}` : "n = 0",
      detail: "Maintain unique prefix in [0..write] while read scans ahead.",
      decision: "init",
    },
  })

  const prep = yield* emitExplicitSortPreprocessingIfNeeded({
    context,
    mode: "remove-duplicates",
    values: parsed.values,
    sortAndSearch: parsed.sortAndSearch,
    pointers: {
      write: n > 0 ? 0 : null,
      read: n > 1 ? 1 : n > 0 ? 0 : null,
    },
  })

  const values = [...prep.sortedValues]
  if (n === 0) {
    const result = emptyResultBase("remove-duplicates")
    result.retainedLength = 0
    result.summary = "Empty array: retained unique length k = 0."
    result.formula = "k = 0"
    yield* emitTwoPointersResult({
      context,
      mode: "remove-duplicates",
      result,
      retainedLength: 0,
      detail: {
        title: "Empty input",
        formula: "k = 0",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  let write = 0
  for (let read = 1; read < n; read++) {
    const readVal = values[read]!
    const writeVal = values[write]!
    const isUnique = readVal !== writeVal

    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.dedup.compare",
      metricDeltas: { reads: 2, comparisons: 1 },
      payload: {
        activePair: [write, read],
        invariant: buildTwoPointersInvariant({
          mode: "remove-duplicates",
          pointers: { write, read },
        }),
        detail: {
          title: isUnique
            ? `New unique element ${readVal} at [${read}]`
            : `Duplicate ${readVal} at [${read}]`,
          formula: `A[${read}] (${readVal}) ${isUnique ? "!==" : "==="} A[${write}] (${writeVal})`,
          detail: isUnique
            ? `Distinct value discovered: advance write to ${write + 1} and copy ${readVal}.`
            : `Duplicate of A[${write}]: skip index ${read}.`,
          decision: isUnique ? "accept-write" : "skip-duplicate",
        },
        metricsDelta: { reads: 2, comparisons: 1 },
      },
    })

    if (isUnique) {
      write += 1
      values[write] = readVal
      yield context.record({
        type: "tp.array.written",
        locationKey: "tp.dedup.write",
        metricDeltas: { writes: 1, pointerMovements: 2 },
        payload: {
          phase: "COMPACTION",
          values: [...values],
          retainedLength: write + 1,
          finalizedIndices: [write],
          invariant: buildTwoPointersInvariant({
            mode: "remove-duplicates",
            pointers: { write, read },
          }),
          detail: {
            title: `Write A[${write}] <- ${readVal}`,
            formula: `A[${write}] = ${readVal} (unique length = ${write + 1})`,
            detail: `Compacted unique value into prefix index ${write}.`,
            decision: "write",
          },
          metricsDelta: { writes: 1, retainedLength: write + 1 },
        },
      })
    } else {
      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.dedup.skip",
        metricDeltas: { duplicateSkips: 1, pointerMovements: 1 },
        payload: {
          phase: "COMPACTION",
          pointers: { write, read: read + 1 < n ? read + 1 : null },
          duplicateSkippedIndices: [read],
          invariant: buildTwoPointersInvariant({
            mode: "remove-duplicates",
            pointers: { write, read },
          }),
          detail: {
            title: `Skip duplicate at [${read}]`,
            formula: `read -> ${read + 1}, write stays ${write}`,
            detail: `Ignored repeated ${readVal} at index ${read}.`,
            decision: "skip",
          },
          metricsDelta: { duplicateSkips: 1, pointerMovements: 1 },
        },
      })
      continue
    }

    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.dedup.advance",
      metricDeltas: { pointerMovements: 1 },
      payload: {
        phase: "COMPACTION",
        pointers: { write, read: read + 1 < n ? read + 1 : null },
        invariant: buildTwoPointersInvariant({
          mode: "remove-duplicates",
          pointers: { write, read },
        }),
        detail: {
          title: `Advance pointers -> write=${write}, read=${read + 1}`,
          formula: `prefix [0..${write}]`,
          detail: "Ready for next sorted comparison.",
          decision: "advance",
        },
        metricsDelta: { pointerMovements: 1 },
      },
    })
  }

  const k = write + 1
  const prefix = values.slice(0, k)
  const result = emptyResultBase("remove-duplicates")
  result.foundMatch = true
  result.retainedLength = k
  result.outputValues = prefix
  result.summary = `Retained ${k} unique element${k === 1 ? "" : "s"} in [0..${k - 1}]: [${prefix.join(", ")}].`
  result.formula = `k = ${k}, unique = [${prefix.join(", ")}]`

  yield* emitTwoPointersResult({
    context,
    mode: "remove-duplicates",
    result,
    finalValues: values,
    retainedLength: k,
    detail: {
      title: "Deduplication complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}

export function* executeRemoveElement(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const values = [...parsed.values]
  const n = values.length
  const targetVal = parsed.removeTargetValue

  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      write: n > 0 ? 0 : null,
      read: n > 0 ? 0 : null,
    },
    detail: {
      title: `Initialize Remove Element (${targetVal})`,
      formula: n > 0 ? `write = 0, read = 0, target = ${targetVal}` : "n = 0",
      detail: `Copy elements !== ${targetVal} sequentially into [0..write-1].`,
      decision: "init",
    },
  })

  if (n === 0) {
    const result = emptyResultBase("remove-element")
    result.retainedLength = 0
    result.summary = "Empty array: retained length k = 0."
    result.formula = "k = 0"
    yield* emitTwoPointersResult({
      context,
      mode: "remove-element",
      result,
      retainedLength: 0,
      detail: {
        title: "Empty input",
        formula: "k = 0",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  let write = 0
  for (let read = 0; read < n; read++) {
    const val = values[read]!
    const keep = val !== targetVal

    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.remove.compare",
      metricDeltas: { reads: 1, comparisons: 1 },
      payload: {
        activePair: [write, read],
        invariant: buildTwoPointersInvariant({
          mode: "remove-element",
          pointers: { write, read },
        }),
        detail: {
          title: keep
            ? `Keep A[${read}] = ${val}`
            : `Remove A[${read}] = ${val}`,
          formula: `A[${read}] (${val}) ${keep ? "!==" : "==="} ${targetVal}`,
          detail: keep
            ? `Value ${val} != ${targetVal}; compact into slot ${write}.`
            : `Matched target ${targetVal}; skip slot ${read}.`,
          decision: keep ? "keep-copy" : "remove-skip",
        },
        metricsDelta: { reads: 1, comparisons: 1 },
      },
    })

    if (keep) {
      values[write] = val
      const writtenAt = write
      write += 1
      yield context.record({
        type: "tp.array.written",
        locationKey: "tp.remove.write",
        metricDeltas: { writes: 1 },
        payload: {
          phase: "COMPACTION",
          values: [...values],
          retainedLength: write,
          finalizedIndices: [writtenAt],
          invariant: buildTwoPointersInvariant({
            mode: "remove-element",
            pointers: { write, read },
          }),
          detail: {
            title: `Write A[${writtenAt}] <- ${val}`,
            formula: `A[${writtenAt}] = ${val}, write -> ${write}`,
            detail: `Compacted non-target value into index ${writtenAt}.`,
            decision: "write",
          },
          metricsDelta: { writes: 1, retainedLength: write },
        },
      })
    } else {
      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.remove.skip",
        metricDeltas: { duplicateSkips: 1 },
        payload: {
          phase: "COMPACTION",
          pointers: { write, read: read + 1 < n ? read + 1 : null },
          eliminatedIndices: [read],
          invariant: buildTwoPointersInvariant({
            mode: "remove-element",
            pointers: { write, read },
          }),
          detail: {
            title: `Skip target ${targetVal} at [${read}]`,
            formula: `write remains ${write}, read -> ${read + 1}`,
            detail: `Target value ${targetVal} excluded from retained prefix.`,
            decision: "skip",
          },
          metricsDelta: { duplicateSkips: 1 },
        },
      })
    }

    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.remove.advance",
      metricDeltas: { pointerMovements: keep ? 2 : 1 },
      payload: {
        phase: "COMPACTION",
        pointers: { write, read: read + 1 < n ? read + 1 : null },
        invariant: buildTwoPointersInvariant({
          mode: "remove-element",
          pointers: { write, read },
        }),
        detail: {
          title: `Move to read=${read + 1}`,
          formula: `write = ${write}, read = ${read + 1}`,
          detail: "Proceeding through remaining array slots.",
          decision: "advance",
        },
        metricsDelta: { pointerMovements: keep ? 2 : 1 },
      },
    })
  }

  const kept = values.slice(0, write)
  const result = emptyResultBase("remove-element")
  result.foundMatch = true
  result.retainedLength = write
  result.outputValues = kept
  result.summary = `Removed all ${targetVal} values; retained ${write} elements: [${kept.join(", ")}].`
  result.formula = `k = ${write}, output = [${kept.join(", ")}]`

  yield* emitTwoPointersResult({
    context,
    mode: "remove-element",
    result,
    finalValues: values,
    retainedLength: write,
    detail: {
      title: "Element removal complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}

export function* executeMoveZeroes(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const values = [...parsed.values]
  const n = values.length

  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      write: n > 0 ? 0 : null,
      read: n > 0 ? 0 : null,
    },
    detail: {
      title: "Initialize Move Zeroes",
      formula: n > 0 ? "write = 0, read = 0" : "n = 0",
      detail: "Scan with read; swap non-zero values to write to pack zeroes at the tail.",
      decision: "init",
    },
  })

  if (n === 0) {
    const result = emptyResultBase("move-zeroes")
    result.retainedLength = 0
    result.summary = "Empty array: nothing to move."
    result.formula = "[]"
    yield* emitTwoPointersResult({
      context,
      mode: "move-zeroes",
      result,
      retainedLength: 0,
      detail: {
        title: "Empty input",
        formula: "[]",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  let write = 0
  for (let read = 0; read < n; read++) {
    const val = values[read]!
    const nonZero = val !== 0

    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.zeroes.compare",
      metricDeltas: { reads: 1, comparisons: 1 },
      payload: {
        activePair: [write, read],
        invariant: buildTwoPointersInvariant({
          mode: "move-zeroes",
          pointers: { write, read },
        }),
        detail: {
          title: nonZero ? `Non-zero ${val} at [${read}]` : `Zero at [${read}]`,
          formula: `A[${read}] = ${val} ${nonZero ? "!== 0" : "=== 0"}`,
          detail: nonZero
            ? write === read
              ? `Already at write boundary [${write}]; advance both pointers.`
              : `Swap non-zero ${val} at [${read}] with zero at [${write}].`
            : `Zero encountered at [${read}]; advance read while holding write at [${write}].`,
          decision: nonZero ? "place-nonzero" : "skip-zero",
        },
        metricsDelta: { reads: 1, comparisons: 1 },
      },
    })

    if (nonZero) {
      if (read !== write) {
        const tmp = values[write]!
        values[write] = values[read]!
        values[read] = tmp
        yield context.record({
          type: "tp.array.written",
          locationKey: "tp.zeroes.swap",
          metricDeltas: { swaps: 1, writes: 2, reads: 2 },
          payload: {
            phase: "COMPACTION",
            values: [...values],
            retainedLength: write + 1,
            finalizedIndices: [write],
            invariant: buildTwoPointersInvariant({
              mode: "move-zeroes",
              pointers: { write, read },
            }),
            detail: {
              title: `Swap A[${write}] <-> A[${read}]`,
              formula: `swap(A[${write}], A[${read}]) -> [${values[write]}, ${values[read]}]`,
              detail: `Moved ${val} forward to [${write}] while deferring zero to [${read}].`,
              decision: "swap",
            },
            metricsDelta: { swaps: 1, writes: 2, reads: 2, retainedLength: write + 1 },
          },
        })
      }
      write += 1
    }

    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.zeroes.step",
      metricDeltas: { pointerMovements: nonZero ? 2 : 1 },
      payload: {
        phase: read + 1 >= n ? "CLEARING_TAIL" : "COMPACTION",
        pointers: { write, read: read + 1 < n ? read + 1 : null },
        invariant: buildTwoPointersInvariant({
          mode: "move-zeroes",
          pointers: { write, read },
        }),
        detail: {
          title: `Pointers write=${write}, read=${read + 1}`,
          formula: `nonZeroPrefix = ${write}`,
          detail: "Non-zero ordering preserved cleanly.",
          decision: "advance",
        },
        metricsDelta: { pointerMovements: nonZero ? 2 : 1 },
      },
    })
  }

  const result = emptyResultBase("move-zeroes")
  result.foundMatch = true
  result.retainedLength = write
  result.outputValues = [...values]
  result.summary = `Moved ${n - write} zero${n - write === 1 ? "" : "es"} to the end; non-zero prefix length = ${write}.`
  result.formula = `[${values.join(", ")}]`

  yield* emitTwoPointersResult({
    context,
    mode: "move-zeroes",
    result,
    finalValues: values,
    retainedLength: write,
    detail: {
      title: "Move Zeroes complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}
