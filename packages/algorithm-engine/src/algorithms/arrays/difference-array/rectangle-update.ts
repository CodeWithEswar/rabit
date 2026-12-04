import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type {
  MatrixCornerDetail,
  RectangleUpdateHistoryEntry,
  RectangleUpdateSpec,
} from "../../../structures/arrays/difference-array-state"
import { assertSafeDifferenceInteger, validateRectangleSpec } from "./schema"

export function directRectangleAdd(
  matrix: number[][],
  update: RectangleUpdateSpec,
): number {
  let writes = 0
  for (let r = update.r1; r <= update.r2; r++) {
    for (let c = update.c1; c <= update.c2; c++) {
      matrix[r]![c] = assertSafeDifferenceInteger(
        matrix[r]![c]! + update.delta,
        `direct matrix [${r}][${c}]`,
      )
      writes += 1
    }
  }
  return writes
}

/**
 * Canonical 4-corner padded rectangle addition:
 * D[r1][c1] += delta
 * D[r1][c2+1] -= delta
 * D[r2+1][c1] -= delta
 * D[r2+1][c2+1] += delta
 */
export function rectangleAdd(
  d: number[][],
  update: RectangleUpdateSpec,
): void {
  const { r1, c1, r2, c2, delta } = update
  const rows = d.length - 1
  const cols = rows >= 0 && d[0] ? d[0].length - 1 : 0
  const check = validateRectangleSpec({ rectangle: update, rows, cols })
  if (!check.valid) {
    throw new Error(check.reason)
  }

  const c00 = assertSafeDifferenceInteger(d[r1]![c1]! + delta, "corner top-left")
  const c01 = assertSafeDifferenceInteger(
    d[r1]![c2 + 1]! - delta,
    "corner top-right",
  )
  const c10 = assertSafeDifferenceInteger(
    d[r2 + 1]![c1]! - delta,
    "corner bottom-left",
  )
  const c11 = assertSafeDifferenceInteger(
    d[r2 + 1]![c2 + 1]! + delta,
    "corner bottom-right",
  )

  d[r1]![c1] = c00
  d[r1]![c2 + 1] = c01
  d[r2 + 1]![c1] = c10
  d[r2 + 1]![c2 + 1] = c11
}

export function* executeRectangleUpdatesWithTrace(params: {
  matrixDifference: number[][]
  directMatrix: number[][]
  rectangles: readonly RectangleUpdateSpec[]
  rows: number
  cols: number
  deferredReconstruction: boolean
  context: ExecutionContextInterface<ExecutionEvent>
}): Generator<
  ExecutionEvent,
  { entries: RectangleUpdateHistoryEntry[]; rejected: boolean },
  undefined
> {
  const {
    matrixDifference,
    directMatrix,
    rectangles,
    rows,
    cols,
    deferredReconstruction,
    context,
  } = params

  const active = rectangles.filter((r) => r.enabled !== false)
  // Validate complete rectangle batch before mutating committed state
  for (const rect of active) {
    const check = validateRectangleSpec({ rectangle: rect, rows, cols })
    if (!check.valid) {
      yield context.record({
        type: "difference.update.rejected",
        locationKey: "update.validate",
        payload: {
          entry: {
            updateId: rect.id,
            left: rect.c1,
            right: rect.c2,
            inclusiveRight: rect.c2,
            endpointConvention: "inclusive",
            delta: rect.delta,
            kind: "apply",
            status: "rejected",
            startIndex: null,
            cancelIndex: null,
            startBefore: null,
            startAfter: null,
            cancelBefore: null,
            cancelAfter: null,
            boundaryReads: 0,
            boundaryWrites: 0,
            additions: 0,
            subtractions: 0,
            affectedCount: 0,
            reason: `Rectangle ${rect.id} rejected: ${check.reason}`,
          },
        },
      })
      return {
        entries: [
          {
            updateId: rect.id,
            r1: rect.r1,
            c1: rect.c1,
            r2: rect.r2,
            c2: rect.c2,
            delta: rect.delta,
            status: "rejected",
            affectedCells: 0,
            corners: [],
            reason: check.reason,
          },
        ],
        rejected: true,
      }
    }
  }

  const entries: RectangleUpdateHistoryEntry[] = []
  for (const rect of active) {
    const affectedCells = (rect.r2 - rect.r1 + 1) * (rect.c2 - rect.c1 + 1)
    yield context.record({
      type: "matrix.rectangle.started",
      locationKey: "update.validate",
      payload: {
        rectangle: { ...rect },
        affectedCells,
      },
    })

    const specs: {
      role: MatrixCornerDetail["role"]
      label: string
      row: number
      col: number
      sign: "+" | "-"
      locationKey: string
    }[] = [
      {
        role: "top-left",
        label: `Start (${rect.r1},${rect.c1})`,
        row: rect.r1,
        col: rect.c1,
        sign: "+",
        locationKey: "rectangle.top-left",
      },
      {
        role: "top-right",
        label: `Horizontal cancel (${rect.r1},${rect.c2 + 1})`,
        row: rect.r1,
        col: rect.c2 + 1,
        sign: "-",
        locationKey: "rectangle.top-right",
      },
      {
        role: "bottom-left",
        label: `Vertical cancel (${rect.r2 + 1},${rect.c1})`,
        row: rect.r2 + 1,
        col: rect.c1,
        sign: "-",
        locationKey: "rectangle.bottom-left",
      },
      {
        role: "bottom-right",
        label: `Diagonal restore (${rect.r2 + 1},${rect.c2 + 1})`,
        row: rect.r2 + 1,
        col: rect.c2 + 1,
        sign: "+",
        locationKey: "rectangle.bottom-right",
      },
    ]

    const corners: MatrixCornerDetail[] = []
    for (const cSpec of specs) {
      const before = matrixDifference[cSpec.row]![cSpec.col]!
      const after = assertSafeDifferenceInteger(
        cSpec.sign === "+" ? before + rect.delta : before - rect.delta,
        `corner ${cSpec.role}`,
      )
      matrixDifference[cSpec.row]![cSpec.col] = after
      const corner: MatrixCornerDetail = {
        label: cSpec.label,
        role: cSpec.role,
        row: cSpec.row,
        col: cSpec.col,
        sign: cSpec.sign,
        effectiveDelta: cSpec.sign === "+" ? rect.delta : -rect.delta,
        before,
        after,
        isSentinelRow: cSpec.row === rows,
        isSentinelCol: cSpec.col === cols,
      }
      corners.push(corner)

      yield context.record({
        type: "matrix.corner.updated",
        locationKey: cSpec.locationKey,
        metricDeltas: {
          reads: 1,
          boundaryReads: 1,
          writes: 1,
          boundaryWrites: 1,
          additions: cSpec.sign === "+" ? 1 : 0,
          subtractions: cSpec.sign === "-" ? 1 : 0,
        },
        payload: {
          rectangleId: rect.id,
          corner,
          delta: rect.delta,
        },
      })
    }

    directRectangleAdd(directMatrix, rect)
    const historyEntry: RectangleUpdateHistoryEntry = {
      updateId: rect.id,
      r1: rect.r1,
      c1: rect.c1,
      r2: rect.r2,
      c2: rect.c2,
      delta: rect.delta,
      status: "applied",
      affectedCells,
      corners,
    }
    entries.push(historyEntry)

    yield context.record({
      type: "difference.matrix.rectangle.completed",
      locationKey: "rectangle.bottom-right",
      payload: {
        historyEntry,
        directMatrix: directMatrix.map((row) => [...row]),
        matrixOutputIsCurrent: !deferredReconstruction,
      },
    })
  }

  return { entries, rejected: false }
}
