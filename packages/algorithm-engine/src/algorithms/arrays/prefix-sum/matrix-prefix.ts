import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  CompletedRectangleResult,
  RectangleOperandDetail,
  RectangleQuerySpec,
} from "../../../structures/arrays/prefix-sum-state"
import { assertSafePrefixInteger } from "./schema"

export function computeDirectRectangleSum(
  matrix: readonly (readonly number[])[],
  rect: RectangleQuerySpec,
): number {
  let sum = 0
  for (let r = rect.top; r <= rect.bottom; r++) {
    for (let c = rect.left; c <= rect.right; c++) {
      sum = assertSafePrefixInteger(
        sum + matrix[r]![c]!,
        `direct rectangle [${r}][${c}]`,
      )
    }
  }
  return sum
}

/**
 * Builds the (rows + 1) x (cols + 1) zero-padded 2D prefix matrix using inclusion-exclusion:
 * P[i+1][j+1] = A[i][j] + P[i][j+1] + P[i+1][j] - P[i][j]
 */
export function* buildMatrixPrefixWithTrace(
  matrix: readonly (readonly number[])[],
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, number[][], undefined> {
  const rows = matrix.length
  const cols = rows === 0 ? 0 : (matrix[0]?.length ?? 0)
  const p = Array.from({ length: rows + 1 }, () =>
    new Array<number>(cols + 1).fill(0),
  )

  yield context.record({
    type: "prefix.construction.started",
    locationKey: "matrix.allocate",
    payload: {
      mode: "matrix-prefix",
      representation: "exclusive",
      length: rows * cols,
    },
  })

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const cell = matrix[i]![j]!
      const above = p[i]![j + 1]!
      const left = p[i + 1]![j]!
      const overlap = p[i]![j]!
      const total = assertSafePrefixInteger(
        cell + above + left - overlap,
        `matrix prefix [${i + 1}][${j + 1}]`,
      )
      p[i + 1]![j + 1] = total

      yield context.record({
        type: "matrix.prefix.cell-computed",
        locationKey: "matrix.compute",
        metricDeltas: {
          reads: 4,
          inputReads: 1,
          prefixReads: 3,
          additions: 2,
          subtractions: 1,
          writes: 1,
          prefixWrites: 1,
        },
        payload: {
          inputRow: i,
          inputCol: j,
          prefixRow: i + 1,
          prefixCol: j + 1,
          inputValue: cell,
          above,
          left,
          overlap,
          value: total,
          formula: `P[${i + 1}][${j + 1}] = ${cell} + ${above} + ${left} - (${overlap})`,
        },
      })
    }
  }

  return p
}

/**
 * Evaluates a validated rectangle sum query against a built 2D padded prefix matrix
 * via four-term inclusion-exclusion in O(1) time.
 */
export function* executeRectangleQueryWithTrace(params: {
  matrix: readonly (readonly number[])[]
  prefixMatrix: readonly (readonly number[])[]
  rectangle: RectangleQuerySpec
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, CompletedRectangleResult, undefined> {
  const { matrix, prefixMatrix, rectangle, context } = params
  const { top, left, bottom, right } = rectangle

  const pFull = prefixMatrix[bottom + 1]![right + 1]!
  const fullOperand: RectangleOperandDetail = {
    label: `P[${bottom + 1}][${right + 1}] (Full)`,
    row: bottom + 1,
    col: right + 1,
    sign: "+",
    value: pFull,
  }
  yield context.record({
    type: "matrix.rectangle.operand-read",
    locationKey: "matrix.query",
    metricDeltas: { reads: 1, prefixReads: 1 },
    payload: {
      rectangle,
      role: "full",
      label: fullOperand.label,
      row: fullOperand.row,
      col: fullOperand.col,
      sign: "+",
      value: pFull,
    },
  })

  const pAbove = prefixMatrix[top]![right + 1]!
  const aboveOperand: RectangleOperandDetail = {
    label: `P[${top}][${right + 1}] (Upper strip)`,
    row: top,
    col: right + 1,
    sign: "-",
    value: pAbove,
  }
  yield context.record({
    type: "matrix.rectangle.operand-read",
    locationKey: "matrix.query",
    metricDeltas: { reads: 1, prefixReads: 1 },
    payload: {
      rectangle,
      role: "above",
      label: aboveOperand.label,
      row: aboveOperand.row,
      col: aboveOperand.col,
      sign: "-",
      value: pAbove,
    },
  })

  const pLeft = prefixMatrix[bottom + 1]![left]!
  const leftOperand: RectangleOperandDetail = {
    label: `P[${bottom + 1}][${left}] (Left strip)`,
    row: bottom + 1,
    col: left,
    sign: "-",
    value: pLeft,
  }
  yield context.record({
    type: "matrix.rectangle.operand-read",
    locationKey: "matrix.query",
    metricDeltas: { reads: 1, prefixReads: 1 },
    payload: {
      rectangle,
      role: "left",
      label: leftOperand.label,
      row: leftOperand.row,
      col: leftOperand.col,
      sign: "-",
      value: pLeft,
    },
  })

  const pOverlap = prefixMatrix[top]![left]!
  const overlapOperand: RectangleOperandDetail = {
    label: `P[${top}][${left}] (Restored overlap)`,
    row: top,
    col: left,
    sign: "+",
    value: pOverlap,
  }
  yield context.record({
    type: "matrix.rectangle.operand-read",
    locationKey: "matrix.query",
    metricDeltas: { reads: 1, prefixReads: 1 },
    payload: {
      rectangle,
      role: "overlap",
      label: overlapOperand.label,
      row: overlapOperand.row,
      col: overlapOperand.col,
      sign: "+",
      value: pOverlap,
    },
  })

  const sum = assertSafePrefixInteger(
    pFull - pAbove - pLeft + pOverlap,
    `rectangle (${top},${left})..(${bottom},${right})`,
  )
  const cells = (bottom - top + 1) * (right - left + 1)
  const formulaText = `P[${bottom + 1}][${right + 1}] - P[${top}][${right + 1}] - P[${bottom + 1}][${left}] + P[${top}][${left}] = ${pFull} - (${pAbove}) - (${pLeft}) + (${pOverlap})`

  const result: CompletedRectangleResult = {
    id: rectangle.id,
    top,
    left,
    bottom,
    right,
    sum,
    cells,
    prefixReads: 4,
    subtractions: 2,
    additions: 1,
    inputReads: 0,
    operands: [fullOperand, aboveOperand, leftOperand, overlapOperand],
    formulaText,
    directVerification: computeDirectRectangleSum(matrix, rectangle),
  }

  yield context.record({
    type: "matrix.rectangle.completed",
    locationKey: "matrix.query",
    metricDeltas: {
      subtractions: 2,
      additions: 1,
      rangeQueriesCompleted: 1,
      directInputReads: cells,
      directAdditions: cells,
    },
    payload: {
      result,
    },
  })

  return result
}
