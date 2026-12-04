import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { MatrixDifferenceConstructionOperand } from "../../../structures/arrays/difference-array-state"
import { assertSafeDifferenceInteger } from "./schema"

/**
 * Reference (m+1) x (n+1) zero-extended 2D difference matrix constructor:
 * D[r][c] = get(r,c) - get(r-1,c) - get(r,c-1) + get(r-1,c-1),
 * with out-of-bounds reads treated as conceptual zero operands.
 */
export function buildMatrixDifference(
  a: readonly (readonly number[])[],
): number[][] {
  const rows = a.length
  const cols = rows === 0 ? 0 : (a[0]?.length ?? 0)
  const d = Array.from({ length: rows + 1 }, () =>
    new Array<number>(cols + 1).fill(0),
  )

  function get(r: number, c: number): number {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return 0
    return a[r]![c]!
  }

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      d[r]![c] = assertSafeDifferenceInteger(
        get(r, c) - get(r - 1, c) - get(r, c - 1) + get(r - 1, c - 1),
        `matrix D[${r}][${c}]`,
      )
    }
  }
  return d
}

export function verifyMatrixZeroSums(d: readonly (readonly number[])[]): {
  rowZeroSumsValid: boolean
  colZeroSumsValid: boolean
} {
  const rows = d.length
  const cols = rows === 0 ? 0 : (d[0]?.length ?? 0)
  const rowZeroSumsValid = d.every(
    (row) => row.reduce((acc, v) => acc + v, 0) === 0,
  )
  let colZeroSumsValid = true
  for (let c = 0; c < cols; c++) {
    let colSum = 0
    for (let r = 0; r < rows; r++) {
      colSum += d[r]![c]!
    }
    if (colSum !== 0) {
      colZeroSumsValid = false
      break
    }
  }
  return { rowZeroSumsValid, colZeroSumsValid }
}

export function* buildMatrixDifferenceWithTrace(params: {
  matrix: readonly (readonly number[])[]
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<ExecutionEvent, number[][], undefined> {
  const { matrix, context } = params
  const rows = matrix.length
  const cols = rows === 0 ? 0 : (matrix[0]?.length ?? 0)
  const d = Array.from({ length: rows + 1 }, () =>
    new Array<number>(cols + 1).fill(0),
  )

  function readPhysical(r: number, c: number): number | null {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return null
    return assertSafeDifferenceInteger(matrix[r]![c]!, `A[${r}][${c}]`)
  }

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const currentInput = readPhysical(r, c)
      const topInput = readPhysical(r - 1, c)
      const leftInput = readPhysical(r, c - 1)
      const diagonalInput = readPhysical(r - 1, c - 1)

      const curVal = currentInput ?? 0
      const topVal = topInput ?? 0
      const leftVal = leftInput ?? 0
      const diagVal = diagonalInput ?? 0

      const physicalReadsUsed =
        (currentInput !== null ? 1 : 0) +
        (topInput !== null ? 1 : 0) +
        (leftInput !== null ? 1 : 0) +
        (diagonalInput !== null ? 1 : 0)
      const conceptualZerosUsed = 4 - physicalReadsUsed

      const resultDiff = assertSafeDifferenceInteger(
        curVal - topVal - leftVal + diagVal,
        `matrix D[${r}][${c}]`,
      )
      d[r]![c] = resultDiff

      const operand: MatrixDifferenceConstructionOperand = {
        row: r,
        col: c,
        currentInput,
        topInput,
        leftInput,
        diagonalInput,
        resultDiff,
        isSentinelCell: r === rows || c === cols,
        conceptualZerosUsed,
        physicalReadsUsed,
        formula: `D[${r}][${c}] = ${curVal} - (${topVal}) - (${leftVal}) + (${diagVal}) = ${resultDiff}`,
      }

      yield context.record({
        type: "matrix.difference.computed",
        locationKey: "matrix.compute-difference",
        metricDeltas: {
          reads: physicalReadsUsed,
          inputReads: physicalReadsUsed,
          subtractions: 2,
          additions: 1,
          writes: 1,
          differenceWrites: 1,
        },
        payload: {
          operand,
        },
      })
    }
  }

  return d
}
