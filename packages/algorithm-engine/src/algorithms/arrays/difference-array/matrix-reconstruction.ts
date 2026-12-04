import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { MatrixOperandBreakdown } from "../../../structures/arrays/difference-array-state"
import { assertSafeDifferenceInteger } from "./schema"

/**
 * Inverse 2D prefix reconstruction recovering logical rows x cols from matrix D:
 * A'[r][c] = D[r][c] + top + left - diagonal
 */
export function reconstructMatrix(
  d: readonly (readonly number[])[],
  rows: number,
  cols: number,
): number[][] {
  const result = Array.from({ length: rows }, () => new Array<number>(cols))
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const top = r > 0 ? result[r - 1]![c]! : 0
      const left = c > 0 ? result[r]![c - 1]! : 0
      const diagonal = r > 0 && c > 0 ? result[r - 1]![c - 1]! : 0
      result[r]![c] = assertSafeDifferenceInteger(
        d[r]![c]! + top + left - diagonal,
        `reconstruct matrix [${r}][${c}]`,
      )
    }
  }
  return result
}

export function* reconstructMatrixWithTrace(params: {
  matrixDifference: readonly (readonly number[])[]
  rows: number
  cols: number
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, number[][], undefined> {
  const { matrixDifference, rows, cols, context } = params
  const result = Array.from({ length: rows }, () => new Array<number>(cols))

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const currentDiff = assertSafeDifferenceInteger(
        matrixDifference[r]![c]!,
        `D[${r}][${c}]`,
      )
      const topValue = r > 0 ? result[r - 1]![c]! : null
      const leftValue = c > 0 ? result[r]![c - 1]! : null
      const diagonalValue = r > 0 && c > 0 ? result[r - 1]![c - 1]! : null

      const prevReads =
        (topValue !== null ? 1 : 0) +
        (leftValue !== null ? 1 : 0) +
        (diagonalValue !== null ? 1 : 0)

      const resultValue = assertSafeDifferenceInteger(
        currentDiff + (topValue ?? 0) + (leftValue ?? 0) - (diagonalValue ?? 0),
        `A'[${r}][${c}]`,
      )
      result[r]![c] = resultValue

      const operand: MatrixOperandBreakdown = {
        row: r,
        col: c,
        currentDiff,
        topValue,
        leftValue,
        diagonalValue,
        resultValue,
        formula: `A'[${r}][${c}] = ${currentDiff} + ${topValue ?? 0} + ${leftValue ?? 0} - (${diagonalValue ?? 0}) = ${resultValue}`,
      }

      yield context.record({
        type: "matrix.reconstruction.cell-computed",
        locationKey: "matrix.reconstruct-cell",
        metricDeltas: {
          reads: 1 + prevReads,
          differenceReads: 1,
          outputReads: prevReads,
          additions: 2,
          subtractions: 1,
          outputWrites: 1,
        },
        payload: {
          operand,
        },
      })
    }
  }

  return result
}
