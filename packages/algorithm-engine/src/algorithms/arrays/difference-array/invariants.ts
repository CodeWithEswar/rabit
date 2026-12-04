import type { DifferenceRepresentation } from "../../../structures/arrays/difference-array-state"
import { verifyClosedSignalInvariant } from "./construction"
import { verifyMatrixZeroSums } from "./matrix-difference"
import { reconstructMatrix } from "./matrix-reconstruction"
import { reconstructFromDifference } from "./reconstruction"

export interface DifferenceInvariantReport {
  valid: boolean
  violations: string[]
}

export function verify1DDifferenceInvariants(params: {
  original: readonly number[]
  difference: readonly number[]
  output: readonly number[]
  expectedDirect: readonly number[]
  representation: DifferenceRepresentation
}): DifferenceInvariantReport {
  const { original, difference, output, expectedDirect, representation } = params
  const n = original.length
  const violations: string[] = []

  const expectedDiffLen = representation === "padded" ? n + 1 : n
  if (difference.length !== expectedDiffLen) {
    violations.push(
      `Difference buffer length ${difference.length} !== expected ${expectedDiffLen}.`,
    )
  }

  if (representation === "padded") {
    const closed = verifyClosedSignalInvariant(difference)
    if (!closed.valid) {
      violations.push(
        `Closed-signal invariant violated: sum(D) = ${closed.sum} (expected 0).`,
      )
    }
  }

  const reconstructed = reconstructFromDifference(difference, n)
  if (output.length !== n) {
    violations.push(`Output length ${output.length} !== original length ${n}.`)
  } else {
    for (let i = 0; i < n; i++) {
      if (reconstructed[i] !== expectedDirect[i]) {
        violations.push(
          `Reconstructed[${i}]=${reconstructed[i]} !== expected direct[${i}]=${expectedDirect[i]}.`,
        )
        break
      }
      if (output[i] !== expectedDirect[i]) {
        violations.push(
          `Output[${i}]=${output[i]} !== expected direct[${i}]=${expectedDirect[i]}.`,
        )
        break
      }
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  }
}

export function verify2DDifferenceInvariants(params: {
  matrixInput: readonly (readonly number[])[]
  matrixDifference: readonly (readonly number[])[]
  matrixOutput: readonly (readonly number[])[]
  expectedDirectMatrix: readonly (readonly number[])[]
}): DifferenceInvariantReport {
  const {
    matrixInput,
    matrixDifference,
    matrixOutput,
    expectedDirectMatrix,
  } = params
  const rows = matrixInput.length
  const cols = rows === 0 ? 0 : (matrixInput[0]?.length ?? 0)
  const violations: string[] = []

  if (matrixDifference.length !== rows + 1) {
    violations.push(
      `Matrix difference row count ${matrixDifference.length} !== expected ${rows + 1}.`,
    )
  } else if (matrixDifference[0]?.length !== cols + 1) {
    violations.push(
      `Matrix difference col count ${matrixDifference[0]?.length ?? 0} !== expected ${cols + 1}.`,
    )
  }

  const zeroSums = verifyMatrixZeroSums(matrixDifference)
  if (!zeroSums.rowZeroSumsValid) {
    violations.push("Matrix padded difference row zero-sum invariant violated.")
  }
  if (!zeroSums.colZeroSumsValid) {
    violations.push("Matrix padded difference column zero-sum invariant violated.")
  }

  const reconstructed = reconstructMatrix(matrixDifference, rows, cols)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (reconstructed[r]![c] !== expectedDirectMatrix[r]![c]) {
        violations.push(
          `Matrix reconstruct[${r}][${c}]=${reconstructed[r]![c]} !== direct=${expectedDirectMatrix[r]![c]}.`,
        )
        break
      }
      if (matrixOutput[r]?.[c] !== expectedDirectMatrix[r]![c]) {
        violations.push(
          `Matrix output[${r}][${c}]=${matrixOutput[r]?.[c]} !== direct=${expectedDirectMatrix[r]![c]}.`,
        )
        break
      }
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  }
}
