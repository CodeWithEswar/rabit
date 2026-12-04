import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import { assertSafePrefixInteger } from "./schema"

/**
 * Builds an exclusive prefix sum array P of length n + 1 where P[0] = 0 and P[i+1] = P[i] + A[i].
 * Note: P[0] = 0 sentinel write is recorded at initialization.
 */
export function* buildExclusivePrefixWithTrace(
  values: readonly number[],
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, number[], undefined> {
  const n = values.length
  const prefix = new Array<number>(n + 1)
  prefix[0] = 0

  yield context.record({
    type: "prefix.construction.started",
    locationKey: "prefix.sentinel",
    payload: {
      mode: "construction",
      representation: "exclusive",
      length: n,
    },
  })

  for (let i = 0; i < n; i++) {
    const prev = prefix[i]!
    const curr = values[i]!
    const sum = assertSafePrefixInteger(prev + curr, `exclusive prefix at index ${i}`)
    prefix[i + 1] = sum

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
        prefixIndex: i + 1,
        inputValue: curr,
        previousPrefixIndex: i,
        previousPrefixValue: prev,
        writtenValue: sum,
        formula: `P[${i + 1}] = P[${i}] + A[${i}] = ${prev} + (${curr})`,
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
      representation: "exclusive",
      prefix: [...prefix],
    },
  })

  return prefix
}
