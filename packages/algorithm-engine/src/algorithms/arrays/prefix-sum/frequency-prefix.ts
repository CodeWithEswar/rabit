import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  CompletedQueryResult,
  RangeQuerySpec,
} from "../../../structures/arrays/prefix-sum-state"

/**
 * Builds an exclusive frequency prefix array F[0..n] from target value equality indicator(A[i] === target),
 * then answers an optional occurrence query O(1) via F[R+1] - F[L].
 */
export function* executeFrequencyPrefixWithTrace(params: {
  values: readonly number[]
  target: number
  query?: RangeQuerySpec
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<
  ExecutionEvent,
  { prefix: number[]; queryResult: CompletedQueryResult | null },
  undefined
> {
  const { values, target, query, context } = params
  const n = values.length
  const prefix = new Array<number>(n + 1)
  prefix[0] = 0

  yield context.record({
    type: "prefix.construction.started",
    locationKey: "prefix.sentinel",
    payload: {
      mode: "frequency-prefix",
      representation: "exclusive",
      length: n,
    },
  })

  for (let i = 0; i < n; i++) {
    const val = values[i]!
    const ind: 0 | 1 = val === target ? 1 : 0
    yield context.record({
      type: "frequency.indicator.computed",
      locationKey: "prefix.read-input",
      metricDeltas: {
        comparisons: 1,
      },
      payload: {
        inputIndex: i,
        inputValue: val,
        target,
        indicatorValue: ind,
      },
    })

    const prev = prefix[i]!
    const nextCount = prev + ind
    prefix[i + 1] = nextCount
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
        inputValue: ind,
        previousPrefixIndex: i,
        previousPrefixValue: prev,
        writtenValue: nextCount,
        formula: `F[${i + 1}] = F[${i}] + indicator(${val} == ${target}) = ${prev} + ${ind}`,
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

  let queryResult: CompletedQueryResult | null = null
  if (query && n > 0) {
    yield context.record({
      type: "prefix.query.started",
      locationKey: "query.validate",
      payload: {
        query,
        representation: "exclusive",
      },
    })

    const rIdx = query.right + 1
    const rVal = prefix[rIdx]!
    yield context.record({
      type: "prefix.query.operand-read",
      locationKey: "query.read-right",
      metricDeltas: { reads: 1, prefixReads: 1 },
      payload: { side: "right", prefixIndex: rIdx, value: rVal },
    })

    const lIdx = query.left
    const lVal = prefix[lIdx]!
    yield context.record({
      type: "prefix.query.operand-read",
      locationKey: "query.read-left",
      metricDeltas: { reads: 1, prefixReads: 1 },
      payload: { side: "left", prefixIndex: lIdx, value: lVal },
    })

    const count = rVal - lVal
    const len = query.right - query.left + 1
    const formulaText = `F[${rIdx}] - F[${lIdx}] = ${rVal} - ${lVal}`
    yield context.record({
      type: "prefix.query.subtracted",
      locationKey: "query.subtract",
      metricDeltas: { subtractions: 1 },
      payload: {
        left: query.left,
        right: query.right,
        sum: count,
        length: len,
        average: count / len,
        formula: formulaText,
        subtractionsDelta: 1,
        additionsDelta: 0,
        divisionsDelta: 0,
      },
    })

    let directCount = 0
    for (let i = query.left; i <= query.right; i++) {
      if (values[i] === target) directCount += 1
    }

    queryResult = {
      id: query.id,
      left: query.left,
      right: query.right,
      sum: count,
      length: len,
      average: count / len,
      prefixReads: 2,
      subtractions: 1,
      additions: 0,
      divisions: 0,
      inputReads: 0,
      leftOperandIndex: lIdx,
      leftOperandValue: lVal,
      rightOperandIndex: rIdx,
      rightOperandValue: rVal,
      formulaText,
      directVerification: directCount,
    }

    yield context.record({
      type: "prefix.query.completed",
      locationKey: "query.return",
      metricDeltas: { rangeQueriesCompleted: 1 },
      payload: { result: queryResult },
    })
  }

  return { prefix, queryResult }
}
