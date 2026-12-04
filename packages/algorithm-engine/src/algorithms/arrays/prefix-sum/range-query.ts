import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  CompletedQueryResult,
  PrefixRepresentation,
  RangeQuerySpec,
} from "../../../structures/arrays/prefix-sum-state"
import { assertSafePrefixInteger } from "./schema"

export function computeDirectRangeSum(
  values: readonly number[],
  left: number,
  right: number,
): number {
  let sum = 0
  for (let i = left; i <= right; i++) {
    sum = assertSafePrefixInteger(sum + values[i]!, "direct verification sum")
  }
  return sum
}

/**
 * Evaluates a validated range query [left, right] against an immutable prefix array.
 * Tracks exact prefixReads, subtractions, length additions, and divisions cleanly without rebuilding.
 */
export function* executeSingleRangeQueryWithTrace(params: {
  values: readonly number[]
  prefix: readonly number[]
  representation: PrefixRepresentation
  query: RangeQuerySpec
  computeAverage?: boolean
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, CompletedQueryResult, undefined> {
  const { values, prefix, representation, query, context } = params
  const { left, right } = query
  const computeAverage = Boolean(params.computeAverage)

  yield context.record({
    type: "prefix.query.started",
    locationKey: "query.validate",
    payload: {
      query,
      representation,
    },
  })

  let rightIdx: number
  let rightVal: number
  let leftIdx: number | null = null
  let leftVal = 0
  let prefixReads = 0
  let subtractions = 0

  if (representation === "exclusive") {
    rightIdx = right + 1
    rightVal = prefix[rightIdx]!
    prefixReads += 1
    yield context.record({
      type: "prefix.query.operand-read",
      locationKey: "query.read-right",
      metricDeltas: { reads: 1, prefixReads: 1 },
      payload: {
        side: "right",
        prefixIndex: rightIdx,
        value: rightVal,
      },
    })

    leftIdx = left
    leftVal = prefix[leftIdx]!
    prefixReads += 1
    yield context.record({
      type: "prefix.query.operand-read",
      locationKey: "query.read-left",
      metricDeltas: { reads: 1, prefixReads: 1 },
      payload: {
        side: "left",
        prefixIndex: leftIdx,
        value: leftVal,
      },
    })
    subtractions = 1
  } else {
    rightIdx = right
    rightVal = prefix[rightIdx]!
    prefixReads += 1
    yield context.record({
      type: "prefix.query.operand-read",
      locationKey: "query.read-right",
      metricDeltas: { reads: 1, prefixReads: 1 },
      payload: {
        side: "right",
        prefixIndex: rightIdx,
        value: rightVal,
      },
    })

    if (left > 0) {
      leftIdx = left - 1
      leftVal = prefix[leftIdx]!
      prefixReads += 1
      yield context.record({
        type: "prefix.query.operand-read",
        locationKey: "query.read-left",
        metricDeltas: { reads: 1, prefixReads: 1 },
        payload: {
          side: "left",
          prefixIndex: leftIdx,
          value: leftVal,
        },
      })
      subtractions = 1
    }
  }

  const sum = assertSafePrefixInteger(
    rightVal - leftVal,
    `range query [${left}, ${right}]`,
  )
  const length = right - left + 1
  const average = sum / length
  const lengthSubtractions = computeAverage ? 1 : 0
  const additionsDelta = computeAverage ? 1 : 0
  const divisionsDelta = computeAverage ? 1 : 0

  const formulaText =
    representation === "exclusive"
      ? `P[${rightIdx}] - P[${leftIdx}] = ${rightVal} - (${leftVal})`
      : left === 0
        ? `P[${rightIdx}] = ${rightVal}`
        : `P[${rightIdx}] - P[${leftIdx}] = ${rightVal} - (${leftVal})`

  yield context.record({
    type: "prefix.query.subtracted",
    locationKey: "query.subtract",
    metricDeltas: {
      subtractions: subtractions + lengthSubtractions,
      additions: additionsDelta,
      divisions: divisionsDelta,
      directInputReads: length,
      directAdditions: length,
    },
    payload: {
      left,
      right,
      sum,
      length,
      average,
      formula: formulaText,
      subtractionsDelta: subtractions + lengthSubtractions,
      additionsDelta,
      divisionsDelta,
    },
  })

  const completed: CompletedQueryResult = {
    id: query.id,
    left,
    right,
    sum,
    length,
    average,
    prefixReads,
    subtractions: subtractions + lengthSubtractions,
    additions: additionsDelta,
    divisions: divisionsDelta,
    inputReads: 0,
    leftOperandIndex: leftIdx,
    leftOperandValue: leftVal,
    rightOperandIndex: rightIdx,
    rightOperandValue: rightVal,
    formulaText,
    directVerification: computeDirectRangeSum(values, left, right),
  }

  yield context.record({
    type: "prefix.query.completed",
    locationKey: "query.return",
    metricDeltas: {
      rangeQueriesCompleted: 1,
    },
    payload: {
      result: completed,
    },
  })

  return completed
}
