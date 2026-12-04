import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { assertSafePrefixInteger } from "./schema"

/**
 * Builds an inclusive prefix sum array P of length n where P[i] = sum(A[0..i]).
 * Emits authentic reads, additions, and prefix writes. For n = 0, performs 0 element operations.
 */
export function* buildInclusivePrefixWithTrace(
  values: readonly number[],
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, number[], undefined> {
  const n = values.length
  const prefix = new Array<number>(n)

  if (n === 0) {
    yield context.record({
      type: "prefix.construction.completed",
      locationKey: "prefix.complete",
      payload: {
        representation: "inclusive",
        prefix: [],
      },
    })
    return prefix
  }

  yield context.record({
    type: "prefix.construction.started",
    locationKey: "prefix.allocate",
    payload: {
      mode: "construction",
      representation: "inclusive",
      length: n,
    },
  })

  const first = values[0]!
  prefix[0] = first
  yield context.record({
    type: "prefix.value.computed",
    locationKey: "prefix.write",
    metricDeltas: {
      reads: 1,
      inputReads: 1,
      writes: 1,
      prefixWrites: 1,
    },
    payload: {
      inputIndex: 0,
      prefixIndex: 0,
      inputValue: first,
      previousPrefixIndex: null,
      previousPrefixValue: null,
      writtenValue: first,
      formula: `P[0] = A[0] = ${first}`,
      inputReadsDelta: 1,
      prefixReadsDelta: 0,
      additionsDelta: 0,
      prefixWritesDelta: 1,
    },
  })

  for (let i = 1; i < n; i++) {
    const prev = prefix[i - 1]!
    const curr = values[i]!
    const sum = assertSafePrefixInteger(prev + curr, `inclusive prefix at index ${i}`)
    prefix[i] = sum

    yield context.record({
      type: "prefix.value.computed",
      locationKey: "prefix.add",
      metricDeltas: {
        reads: 2,
        inputReads: 1,
        prefixReads: 1,
        additions: 1,
        writes: 1,
        prefixWrites: 1,
      },
      payload: {
        inputIndex: i,
        prefixIndex: i,
        inputValue: curr,
        previousPrefixIndex: i - 1,
        previousPrefixValue: prev,
        writtenValue: sum,
        formula: `P[${i}] = P[${i - 1}] + A[${i}] = ${prev} + (${curr})`,
        inputReadsDelta: 1,
        prefixReadsDelta: 1,
        additionsDelta: 1,
        prefixWritesDelta: 1,
      },
    })
  }

  yield context.record({
    type: "prefix.construction.completed",
    locationKey: "prefix.complete",
    payload: {
      representation: "inclusive",
      prefix: [...prefix],
    },
  })

  return prefix
}
