import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { CompletedQueryResult, RangeQuerySpec } from "../../../structures/arrays/prefix-sum-state"
import type { SuffixRepresentation } from "../../../structures/arrays/suffix-sum-state"
import { computeDirectRangeSum } from "../prefix-sum/range-query"
import { assertSafeSuffixInteger } from "./schema"

export function* executeSuffixRangeQueryWithTrace(params: {
  values: readonly number[]
  suffix: readonly number[]
  representation: SuffixRepresentation
  query: RangeQuerySpec
  computeAverage: boolean
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, CompletedQueryResult, undefined> {
  const { values, suffix, representation, query, computeAverage, context } = params
  const { left, right } = query
  const n = values.length

  yield context.record({
    type: "suffix.query.started",
    locationKey: "query.read-left",
    payload: {
      queryId: query.id,
      left,
      right,
      representation,
      isSuffixAverage: computeAverage,
    },
  })

  let sum = 0
  let suffixReads = 0
  let subtractions = 0
  let additions = 0
  let inputReads = 0
  let leftOperandIndex: number | null = null
  let leftOperandValue = 0
  let rightOperandIndex = right
  let rightOperandValue = 0
  let formulaText = ""

  if (representation === "padded-inclusive") {
    const sLeft = suffix[left]!
    const sRightNext = suffix[right + 1]!
    yield context.record({
      type: "suffix.query.operand-read",
      locationKey: "query.read-left",
      metricDeltas: { reads: 1, suffixReads: 1 },
      payload: {
        operandRole: "left-bound",
        source: "suffix",
        index: left,
        value: sLeft,
      },
    })
    yield context.record({
      type: "suffix.query.operand-read",
      locationKey: "query.read-right",
      metricDeltas: { reads: 1, suffixReads: 1 },
      payload: {
        operandRole: "right-bound",
        source: "suffix",
        index: right + 1,
        value: sRightNext,
      },
    })

    sum = assertSafeSuffixInteger(
      sLeft - sRightNext,
      `padded suffix range [${left}, ${right}]`,
    )
    suffixReads = 2
    subtractions = 1
    leftOperandIndex = left
    leftOperandValue = sLeft
    rightOperandIndex = right + 1
    rightOperandValue = sRightNext
    formulaText = `S[${left}] - S[${right + 1}] = ${sLeft} - ${sRightNext} = ${sum}`

    yield context.record({
      type: "suffix.query.subtracted",
      locationKey: "query.subtract",
      metricDeltas: { subtractions: 1 },
      payload: { left, right, leftVal: sLeft, rightVal: sRightNext, sum },
    })
  } else if (representation === "inclusive") {
    const sLeft = suffix[left]!
    yield context.record({
      type: "suffix.query.operand-read",
      locationKey: "query.read-left",
      metricDeltas: { reads: 1, suffixReads: 1 },
      payload: {
        operandRole: right === n - 1 ? "singleton" : "left-bound",
        source: "suffix",
        index: left,
        value: sLeft,
      },
    })

    if (right === n - 1) {
      sum = sLeft
      suffixReads = 1
      subtractions = 0
      leftOperandIndex = left
      leftOperandValue = sLeft
      rightOperandIndex = n - 1
      rightOperandValue = 0
      formulaText = `S[${left}] = ${sLeft} (full suffix through n-1; no S[n] read)`
    } else {
      const sRightNext = suffix[right + 1]!
      yield context.record({
        type: "suffix.query.operand-read",
        locationKey: "query.read-right",
        metricDeltas: { reads: 1, suffixReads: 1 },
        payload: {
          operandRole: "right-bound",
          source: "suffix",
          index: right + 1,
          value: sRightNext,
        },
      })
      sum = assertSafeSuffixInteger(
        sLeft - sRightNext,
        `inclusive suffix range [${left}, ${right}]`,
      )
      suffixReads = 2
      subtractions = 1
      leftOperandIndex = left
      leftOperandValue = sLeft
      rightOperandIndex = right + 1
      rightOperandValue = sRightNext
      formulaText = `S[${left}] - S[${right + 1}] = ${sLeft} - ${sRightNext} = ${sum}`

      yield context.record({
        type: "suffix.query.subtracted",
        locationKey: "query.subtract",
        metricDeltas: { subtractions: 1 },
        payload: { left, right, leftVal: sLeft, rightVal: sRightNext, sum },
      })
    }
  } else {
    // Unpadded exclusive suffix E[i] = sum(A[i+1..n-1])
    if (left === 0) {
      const a0 = values[0]!
      const e0 = suffix[0]!
      const eRight = suffix[right]!
      yield context.record({
        type: "suffix.query.operand-read",
        locationKey: "query.read-left",
        metricDeltas: { reads: 1, inputReads: 1 },
        payload: {
          operandRole: "first-input",
          source: "input",
          index: 0,
          value: a0,
        },
      })
      yield context.record({
        type: "suffix.query.operand-read",
        locationKey: "query.read-left",
        metricDeltas: { reads: 1, suffixReads: 1 },
        payload: {
          operandRole: "left-bound",
          source: "suffix",
          index: 0,
          value: e0,
        },
      })
      yield context.record({
        type: "suffix.query.operand-read",
        locationKey: "query.read-right",
        metricDeltas: { reads: 1, suffixReads: 1 },
        payload: {
          operandRole: "right-bound",
          source: "suffix",
          index: right,
          value: eRight,
        },
      })

      const total0 = assertSafeSuffixInteger(a0 + e0, "exclusive A[0] + E[0]")
      sum = assertSafeSuffixInteger(
        total0 - eRight,
        `exclusive suffix range [0, ${right}]`,
      )
      inputReads = 1
      suffixReads = 2
      additions = 1
      subtractions = 1
      leftOperandIndex = 0
      leftOperandValue = total0
      rightOperandIndex = right
      rightOperandValue = eRight
      formulaText = `A[0] (${a0}) + E[0] (${e0}) - E[${right}] (${eRight}) = ${sum}`

      yield context.record({
        type: "suffix.query.subtracted",
        locationKey: "query.subtract",
        metricDeltas: { additions: 1, subtractions: 1 },
        payload: { left, right, leftVal: total0, rightVal: eRight, sum },
      })
    } else {
      const eLeftPrev = suffix[left - 1]!
      const eRight = suffix[right]!
      yield context.record({
        type: "suffix.query.operand-read",
        locationKey: "query.read-left",
        metricDeltas: { reads: 1, suffixReads: 1 },
        payload: {
          operandRole: "left-bound",
          source: "suffix",
          index: left - 1,
          value: eLeftPrev,
        },
      })
      yield context.record({
        type: "suffix.query.operand-read",
        locationKey: "query.read-right",
        metricDeltas: { reads: 1, suffixReads: 1 },
        payload: {
          operandRole: "right-bound",
          source: "suffix",
          index: right,
          value: eRight,
        },
      })
      sum = assertSafeSuffixInteger(
        eLeftPrev - eRight,
        `exclusive suffix range [${left}, ${right}]`,
      )
      suffixReads = 2
      subtractions = 1
      leftOperandIndex = left - 1
      leftOperandValue = eLeftPrev
      rightOperandIndex = right
      rightOperandValue = eRight
      formulaText = `E[${left - 1}] - E[${right}] = ${eLeftPrev} - ${eRight} = ${sum}`

      yield context.record({
        type: "suffix.query.subtracted",
        locationKey: "query.subtract",
        metricDeltas: { subtractions: 1 },
        payload: { left, right, leftVal: eLeftPrev, rightVal: eRight, sum },
      })
    }
  }

  const length = right - left + 1
  const average = sum / length
  if (computeAverage) {
    formulaText = `${formulaText} | avg = ${sum}/${length} (${average.toFixed(4)})`
  }

  const directVerification = computeDirectRangeSum(values, left, right)
  const completed: CompletedQueryResult = {
    id: query.id,
    left,
    right,
    sum,
    length,
    average,
    prefixReads: suffixReads,
    subtractions,
    additions,
    divisions: computeAverage ? 1 : 0,
    inputReads,
    leftOperandIndex,
    leftOperandValue,
    rightOperandIndex,
    rightOperandValue,
    formulaText,
    directVerification,
  }

  yield context.record({
    type: "suffix.query.completed",
    locationKey: "query.return",
    metricDeltas: {
      rangeQueriesCompleted: 1,
      divisions: computeAverage ? 1 : 0,
      directInputReads: length,
      directAdditions: Math.max(0, length - 1),
    },
    payload: { result: completed },
  })

  return completed
}
