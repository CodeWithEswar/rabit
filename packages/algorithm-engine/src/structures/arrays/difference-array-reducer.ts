import type { ArrayItemState, UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  DifferenceArrayMode,
  DifferenceArrayVisualizationState,
  DifferenceMetrics,
  DifferencePhase,
  DifferenceRepresentation,
  EndpointConvention,
  MatrixCornerDetail,
  RangeUpdateSpec,
  RectangleUpdateSpec,
} from "./difference-array-state"

export function createEmptyDifferenceMetrics(
  allocatedSlots = 0,
  initializationWrites = 0,
): DifferenceMetrics {
  return {
    inputReads: 0,
    differenceReads: 0,
    additions: 0,
    subtractions: 0,
    negations: 0,
    differenceWrites: 0,
    boundaryReads: 0,
    boundaryWrites: 0,
    outputReads: 0,
    outputWrites: 0,
    allocatedSlots,
    initializationWrites,
    sentinelVerifications: 0,
    conceptualZeroOperands: 0,
    affectedElements: 0,
  }
}

function buildDefaultDifferenceInputVersion(
  mode: DifferenceArrayMode,
  representation: DifferenceRepresentation,
  values: readonly number[],
  matrix: readonly (readonly number[])[],
): string {
  if (
    mode === "matrix-construction" ||
    mode === "matrix-update" ||
    mode === "matrix-reconstruction"
  ) {
    return `${mode}:matrix:${JSON.stringify(matrix)}`
  }
  return `${mode}:${representation}:[${values.join(",")}]`
}

export function createInitialDifferenceArrayState(
  options: {
    mode?: DifferenceArrayMode
    representation?: DifferenceRepresentation
    endpointConvention?: EndpointConvention
    values?: readonly number[]
    capacity?: number
    updates?: readonly RangeUpdateSpec[]
    matrix?: readonly (readonly number[])[]
    rectangles?: readonly RectangleUpdateSpec[]
    inputVersion?: string
  } = {},
): DifferenceArrayVisualizationState {
  const mode = options.mode ?? "single-update"
  const isMatrixMode =
    mode === "matrix-construction" ||
    mode === "matrix-update" ||
    mode === "matrix-reconstruction"
  const representation = options.representation ?? "padded"
  const endpointConvention = options.endpointConvention ?? "inclusive"
  const original = options.values ? [...options.values] : []
  const logicalLength = original.length
  const capacity = Math.max(logicalLength, options.capacity ?? logicalLength)
  const items: ArrayItemState[] = original.map((value, idx) => ({
    id: `da-${idx}`,
    value,
    initialIndex: idx,
  }))

  const diffLength = isMatrixMode
    ? 0
    : representation === "padded"
      ? logicalLength + 1
      : logicalLength

  const matrixInput = options.matrix ? options.matrix.map((row) => [...row]) : []
  const matrixRows = matrixInput.length
  const matrixCols = matrixRows === 0 ? 0 : (matrixInput[0]?.length ?? 0)
  const matrixDifference: (number | null)[][] = isMatrixMode
    ? Array.from({ length: matrixRows + 1 }, () =>
        Array.from({ length: matrixCols + 1 }, () => null),
      )
    : []
  const matrixOutput: (number | null)[][] = isMatrixMode
    ? Array.from({ length: matrixRows }, () =>
        Array.from({ length: matrixCols }, () => null),
      )
    : []
  const directMatrixOutput: (number | null)[][] =
    mode === "matrix-update" || mode === "matrix-reconstruction"
      ? matrixInput.map((row) => [...row])
      : []

  return {
    mode,
    phase: "initial",
    representation,
    endpointConvention,
    inputVersion:
      options.inputVersion ??
      buildDefaultDifferenceInputVersion(mode, representation, original, matrixInput),
    reusedSnapshot: false,
    original,
    items,
    logicalLength,
    capacity,
    difference: Array.from({ length: diffLength }, () => null),
    initialDifference: null,
    output: original.map((v) => v),
    directOutput: mode === "direct-comparison" ? [...original] : [],
    outputIsCurrent: true,
    closedSignalSum: null,
    closedSignalValid: null,
    sentinelVerified: false,
    activeIndex: null,
    activeReadIndices: [],
    activeStartBoundary: null,
    activeCancelBoundary: null,
    activeRange: null,
    activeDelta: null,
    activeUpdateId: null,
    runningSum: 0,
    pendingUpdates: options.updates ? options.updates.map((u) => ({ ...u })) : [],
    updateHistory: {
      entries: [],
      rejectedCount: 0,
    },
    coverageResult: null,
    comparison: null,
    matrixInput,
    matrixRows,
    matrixCols,
    matrixDifference,
    matrixOutput,
    directMatrixOutput,
    matrixOutputIsCurrent: true,
    matrixRowZeroSumsValid: null,
    matrixColZeroSumsValid: null,
    activeMatrixCoord: null,
    activeRectangle: options.rectangles?.[0] ? { ...options.rectangles[0] } : null,
    activeCornerMarkers: [],
    activeMatrixOperand: null,
    activeMatrixConstructOperand: null,
    rectangleHistory: [],
    metrics: createEmptyDifferenceMetrics(),
    currentOperation: null,
    historyRows: [],
    errorMessage: null,
  }
}

export function cloneDifferenceArrayState(
  state: DifferenceArrayVisualizationState,
): DifferenceArrayVisualizationState {
  return {
    ...state,
    original: [...state.original],
    items: state.items.map((item) => ({ ...item })),
    difference: [...state.difference],
    initialDifference: state.initialDifference ? [...state.initialDifference] : null,
    output: [...state.output],
    directOutput: [...state.directOutput],
    activeReadIndices: [...state.activeReadIndices],
    activeRange: state.activeRange ? [state.activeRange[0], state.activeRange[1]] : null,
    pendingUpdates: state.pendingUpdates.map((u) => ({ ...u })),
    updateHistory: {
      entries: state.updateHistory.entries.map((e) => ({ ...e })),
      rejectedCount: state.updateHistory.rejectedCount,
    },
    coverageResult: state.coverageResult
      ? {
          ...state.coverageResult,
          coverage: [...state.coverageResult.coverage],
          maximizingIndices: [...state.coverageResult.maximizingIndices],
          contiguousRegions: state.coverageResult.contiguousRegions.map((r) => ({ ...r })),
        }
      : null,
    comparison: state.comparison ? { ...state.comparison } : null,
    matrixInput: state.matrixInput.map((row) => [...row]),
    matrixDifference: state.matrixDifference.map((row) => [...row]),
    matrixOutput: state.matrixOutput.map((row) => [...row]),
    directMatrixOutput: state.directMatrixOutput.map((row) => [...row]),
    activeMatrixCoord: state.activeMatrixCoord
      ? [state.activeMatrixCoord[0], state.activeMatrixCoord[1]]
      : null,
    activeRectangle: state.activeRectangle ? { ...state.activeRectangle } : null,
    activeCornerMarkers: state.activeCornerMarkers.map((c) => ({ ...c })),
    activeMatrixOperand: state.activeMatrixOperand
      ? { ...state.activeMatrixOperand }
      : null,
    activeMatrixConstructOperand: state.activeMatrixConstructOperand
      ? { ...state.activeMatrixConstructOperand }
      : null,
    rectangleHistory: state.rectangleHistory.map((r) => ({
      ...r,
      corners: r.corners.map((c) => ({ ...c })),
    })),
    metrics: { ...state.metrics },
    currentOperation: state.currentOperation ? { ...state.currentOperation } : null,
    historyRows: state.historyRows.map((row) => ({ ...row })),
  }
}

function appendHistoryRow(
  next: DifferenceArrayVisualizationState,
  stepIndex: number,
  phase: DifferencePhase,
  activeIndex: number | null,
  operation: string,
  explanation: string,
) {
  if (next.historyRows.length >= 240) return
  next.historyRows.push({
    stepIndex,
    phase,
    activeIndex,
    operation,
    explanation,
  })
}

function syncClosedSignal(next: DifferenceArrayVisualizationState) {
  if (next.representation !== "padded") {
    next.closedSignalSum = null
    next.closedSignalValid = null
    return
  }
  if (next.difference.some((v) => v === null)) {
    next.closedSignalSum = null
    next.closedSignalValid = null
    return
  }
  const sum = next.difference.reduce<number>((acc, v) => acc + (v ?? 0), 0)
  next.closedSignalSum = sum
  next.closedSignalValid = sum === 0
}

function syncMatrixZeroSums(next: DifferenceArrayVisualizationState) {
  const rows = next.matrixDifference.length
  const cols = rows === 0 ? 0 : (next.matrixDifference[0]?.length ?? 0)
  if (rows === 0 || cols === 0) {
    next.matrixRowZeroSumsValid = null
    next.matrixColZeroSumsValid = null
    return
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (next.matrixDifference[r]![c] === null) {
        next.matrixRowZeroSumsValid = null
        next.matrixColZeroSumsValid = null
        return
      }
    }
  }
  next.matrixRowZeroSumsValid = next.matrixDifference.every(
    (row) => row.reduce<number>((acc, v) => acc + (v ?? 0), 0) === 0,
  )
  let colsValid = true
  for (let c = 0; c < cols; c++) {
    let colSum = 0
    for (let r = 0; r < rows; r++) {
      colSum += next.matrixDifference[r]![c] ?? 0
    }
    if (colSum !== 0) {
      colsValid = false
      break
    }
  }
  next.matrixColZeroSumsValid = colsValid
}

export function reduceDifferenceArrayEvent(
  state: DifferenceArrayVisualizationState,
  event: ExecutionEvent,
): DifferenceArrayVisualizationState {
  const next = cloneDifferenceArrayState(state)

  switch (event.type) {
    case "difference.initialized": {
      const p = event.payload
      next.mode = p.mode
      next.representation = p.representation
      next.endpointConvention = p.endpointConvention
      next.inputVersion = p.inputVersion
      next.reusedSnapshot = p.reusedSnapshot
      next.original = [...p.original]
      next.logicalLength = p.original.length
      next.capacity = p.capacity
      next.items = p.original.map((value, idx) => ({
        id: `da-${idx}`,
        value,
        initialIndex: idx,
      }))
      next.pendingUpdates = p.updates.map((u) => ({ ...u }))
      next.matrixInput = p.matrixInput.map((row) => [...row])
      next.matrixRows = p.matrixInput.length
      next.matrixCols = p.matrixInput.length === 0 ? 0 : (p.matrixInput[0]?.length ?? 0)

      const isMatrix =
        p.mode === "matrix-construction" ||
        p.mode === "matrix-update" ||
        p.mode === "matrix-reconstruction"

      if (isMatrix) {
        next.difference = []
        next.output = []
        next.directOutput = []
        next.matrixDifference = p.prefilledMatrixDifference
          ? p.prefilledMatrixDifference.map((row) => [...row])
          : Array.from({ length: next.matrixRows + 1 }, () =>
              Array.from({ length: next.matrixCols + 1 }, () => null),
            )
        next.matrixOutput = Array.from({ length: next.matrixRows }, () =>
          Array.from({ length: next.matrixCols }, () => null),
        )
        next.directMatrixOutput = p.matrixInput.map((row) => [...row])
        next.matrixOutputIsCurrent = true
        next.phase = p.reusedSnapshot ? "difference_constructed" : "constructing_matrix"
      } else {
        const diffLen =
          p.representation === "padded" ? p.original.length + 1 : p.original.length
        next.difference = p.prefilledDifference
          ? [...p.prefilledDifference]
          : Array.from({ length: diffLen }, () => null)
        next.initialDifference = p.prefilledDifference
          ? [...p.prefilledDifference]
          : null
        next.output = p.original.map((v) => v)
        next.directOutput = p.mode === "direct-comparison" ? [...p.original] : []
        next.outputIsCurrent = true
        next.phase = p.reusedSnapshot ? "difference_constructed" : "constructing_difference"
      }

      next.metrics = createEmptyDifferenceMetrics(
        p.allocatedSlots,
        p.initializationWrites,
      )
      next.activeIndex = null
      next.activeReadIndices = []
      next.activeStartBoundary = null
      next.activeCancelBoundary = null
      next.activeRange = null
      next.activeDelta = null
      next.activeUpdateId = null
      next.runningSum = 0
      next.updateHistory = { entries: [], rejectedCount: 0 }
      next.rectangleHistory = []
      next.coverageResult = null
      next.comparison = null
      next.activeMatrixCoord = null
      next.activeRectangle = null
      next.activeCornerMarkers = []
      next.activeMatrixOperand = null
      next.activeMatrixConstructOperand = null
      next.sentinelVerified = false
      next.errorMessage = null
      syncClosedSignal(next)
      syncMatrixZeroSums(next)
      next.currentOperation = {
        label: p.reusedSnapshot ? "Snapshot reused" : "Allocate difference storage",
        detail: p.reusedSnapshot
          ? `Reused cached ${p.representation} difference snapshot (${p.inputVersion}).`
          : `Allocated ${p.allocatedSlots} ${isMatrix ? "matrix difference" : p.representation} slots.`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        next.currentOperation.label,
        next.currentOperation.detail,
      )
      return next
    }

    case "difference.construction.started": {
      next.phase = "constructing_difference"
      next.activeIndex = null
      next.activeReadIndices = []
      next.currentOperation = {
        label: "Start construction",
        detail: `Constructing ${event.payload.representation} difference array for n = ${event.payload.length}.`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        next.currentOperation.label,
        next.currentOperation.detail,
      )
      return next
    }

    case "difference.operand.read": {
      const p = event.payload
      next.phase = "constructing_difference"
      next.activeIndex = p.targetIndex
      next.activeReadIndices = [...p.readIndices]
      next.metrics.inputReads += p.readCount
      next.currentOperation = {
        label: `Read operands for D[${p.targetIndex}]`,
        formula: p.formula,
        detail: `Read input index [${p.readIndices.join(", ")}] = [${p.readValues.join(", ")}].`,
      }
      return next
    }

    case "difference.value.computed": {
      const p = event.payload
      next.phase = "constructing_difference"
      next.activeIndex = p.targetIndex
      next.difference[p.targetIndex] = p.value
      next.metrics.differenceWrites += 1
      if (p.isNegation) {
        next.metrics.negations += 1
      } else if (p.isSubtraction) {
        next.metrics.subtractions += 1
      }
      syncClosedSignal(next)
      next.currentOperation = {
        label: p.isSentinel
          ? `Write sentinel D[${p.targetIndex}]`
          : `Write D[${p.targetIndex}] = ${p.value}`,
        formula: p.formula,
        detail: p.detail,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        p.targetIndex,
        next.currentOperation.label,
        p.formula,
      )
      return next
    }

    case "difference.construction.completed": {
      const p = event.payload
      next.phase = "difference_constructed"
      next.difference = [...p.difference]
      next.initialDifference = [...p.difference]
      next.activeIndex = null
      next.activeReadIndices = []
      next.closedSignalSum = p.closedSignalSum
      next.closedSignalValid = p.closedSignalValid
      next.currentOperation = {
        label: "Construction completed",
        formula:
          p.closedSignalSum !== null
            ? `sum(D) = ${p.closedSignalSum}`
            : `len(D) = ${p.difference.length}`,
        detail: `Constructed ${p.representation} difference array [${p.difference.join(", ")}].`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        next.currentOperation.label,
        next.currentOperation.detail,
      )
      return next
    }

    case "difference.update.started": {
      const p = event.payload
      next.phase = "applying_update"
      next.activeUpdateId = p.updateId
      next.activeStartBoundary = p.startIndex
      next.activeCancelBoundary = p.cancelIndex
      next.activeRange = p.inclusiveRange
      next.activeDelta = p.delta
      next.activeIndex = p.startIndex
      next.activeReadIndices = []
      next.metrics.affectedElements += p.affectedCount
      next.currentOperation = {
        label:
          p.kind === "undo"
            ? `Undo update ${p.updateId}`
            : p.kind === "redo"
              ? `Redo update ${p.updateId}`
              : `Record update [${p.left}, ${p.right}${p.endpointConvention === "half-open" ? ")" : "]"} (${p.delta >= 0 ? "+" : ""}${p.delta})`,
        formula:
          p.cancelIndex !== null
            ? `D[${p.startIndex}] += ${p.delta}, D[${p.cancelIndex}] -= ${p.delta}`
            : `D[${p.startIndex}] += ${p.delta}`,
        detail: `${p.affectedCount} logical elements affected via ${p.cancelIndex !== null ? "2" : "1"} boundary update(s).`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        p.startIndex,
        next.currentOperation.label,
        next.currentOperation.detail,
      )
      return next
    }

    case "difference.boundary.read": {
      const p = event.payload
      next.phase = "applying_update"
      next.activeIndex = p.index
      next.metrics.differenceReads += 1
      next.metrics.boundaryReads += 1
      next.currentOperation = {
        label: `Read ${p.role === "start" ? "start" : "cancellation"} boundary D[${p.index}]`,
        formula: `D[${p.index}] = ${p.value}`,
        detail: `Current value at ${p.role} boundary D[${p.index}] is ${p.value}.`,
      }
      return next
    }

    case "difference.boundary.updated": {
      const p = event.payload
      next.phase = "applying_update"
      next.activeIndex = p.index
      next.difference[p.index] = p.after
      next.metrics.differenceWrites += 1
      next.metrics.boundaryWrites += 1
      if (p.op === "add") {
        next.metrics.additions += 1
      } else {
        next.metrics.subtractions += 1
      }
      if (next.mode === "direct-comparison" && p.directWrittenCount !== undefined) {
        next.directOutput = p.directSnapshot ? [...p.directSnapshot] : next.directOutput
      }
      syncClosedSignal(next)
      next.currentOperation = {
        label:
          p.role === "start"
            ? `Start boundary D[${p.index}]`
            : p.isSentinel
              ? `Sentinel cancellation D[${p.index}]`
              : `Cancel boundary D[${p.index}]`,
        formula: p.formula,
        detail: `Updated D[${p.index}]: ${p.before} -> ${p.after}.`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        p.index,
        next.currentOperation.label,
        p.formula,
      )
      return next
    }

    case "difference.output.invalidated": {
      next.outputIsCurrent = false
      next.currentOperation = {
        label: "Materialized output invalidated",
        detail: event.payload.reason,
      }
      return next
    }

    case "difference.update.completed": {
      const p = event.payload
      next.phase = "update_applied"
      next.activeIndex = null
      next.outputIsCurrent = p.outputIsCurrent
      next.closedSignalSum = p.closedSignalSum
      next.closedSignalValid = p.closedSignalValid
      next.updateHistory.entries.push({ ...p.entry })
      next.currentOperation = {
        label: p.entry.kind === "undo" ? "Undo committed" : "Range update committed",
        formula:
          p.entry.cancelIndex !== null
            ? `D[${p.entry.startIndex}] = ${p.entry.startAfter}, D[${p.entry.cancelIndex}] = ${p.entry.cancelAfter}`
            : `D[${p.entry.startIndex}] = ${p.entry.startAfter}`,
        detail:
          p.outputIsCurrent
            ? "Boundary writes committed."
            : "Boundary writes committed; materialized output is now stale until reconstruction.",
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        next.currentOperation.label,
        next.currentOperation.detail,
      )
      return next
    }

    case "difference.update.rejected": {
      const p = event.payload
      next.phase = "update_rejected"
      next.activeIndex = null
      next.activeStartBoundary = null
      next.activeCancelBoundary = null
      next.activeRange = null
      next.updateHistory.entries.push({ ...p.entry })
      next.updateHistory.rejectedCount += 1
      next.errorMessage = p.entry.reason ?? "Rejected invalid range update."
      next.currentOperation = {
        label: "Range update rejected (atomic)",
        detail: next.errorMessage,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        next.currentOperation.label,
        next.errorMessage,
      )
      return next
    }

    case "difference.reconstruction.started": {
      next.phase = "reconstructing_output"
      next.activeIndex = 0
      next.activeStartBoundary = null
      next.activeCancelBoundary = null
      next.activeRange = null
      next.activeDelta = null
      next.runningSum = 0
      next.output = Array.from({ length: event.payload.logicalLength }, () => null)
      next.currentOperation = {
        label: "Start prefix reconstruction",
        formula: "A'[i] = sum(D[0..i])",
        detail: `Recovering ${event.payload.logicalLength} logical elements from difference buffer.`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        0,
        next.currentOperation.label,
        next.currentOperation.detail,
      )
      return next
    }

    case "difference.accumulator.updated": {
      const p = event.payload
      next.phase = "reconstructing_output"
      next.activeIndex = p.index
      next.runningSum = p.nextRunningSum
      next.metrics.differenceReads += 1
      next.metrics.additions += 1
      next.currentOperation = {
        label: `Accumulate running sum at index ${p.index}`,
        formula: `${p.prevRunningSum} + (${p.diffValue}) = ${p.nextRunningSum}`,
        detail: `Read D[${p.index}] = ${p.diffValue}; running sum becomes ${p.nextRunningSum}.`,
      }
      return next
    }

    case "difference.output.written": {
      const p = event.payload
      next.phase = "reconstructing_output"
      next.activeIndex = p.index
      next.output[p.index] = p.value
      next.metrics.outputWrites += 1
      next.currentOperation = {
        label: `Write Output[${p.index}] = ${p.value}`,
        formula: `Output[${p.index}] = ${p.value}`,
        detail: `Materialized reconstructed element at index ${p.index}.`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        p.index,
        next.currentOperation.label,
        next.currentOperation.detail,
      )
      return next
    }

    case "difference.reconstruction.completed": {
      const p = event.payload
      next.phase = "output_materialized"
      next.activeIndex = null
      next.output = [...p.output]
      next.outputIsCurrent = true
      next.sentinelVerified = p.sentinelVerified
      if (p.sentinelVerified) {
        next.metrics.sentinelVerifications += 1
      }
      next.currentOperation = {
        label: "Reconstruction completed",
        formula: `Output = [${p.output.join(", ")}]`,
        detail: `Reconstructed all ${p.output.length} elements in ${p.output.length} prefix additions.`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        next.currentOperation.label,
        next.currentOperation.detail,
      )
      return next
    }

    case "matrix.difference.computed": {
      const p = event.payload
      next.phase = "constructing_matrix"
      next.activeMatrixCoord = [p.operand.row, p.operand.col]
      next.matrixDifference[p.operand.row]![p.operand.col] = p.operand.resultDiff
      next.activeMatrixConstructOperand = { ...p.operand }
      next.metrics.inputReads += p.operand.physicalReadsUsed
      next.metrics.conceptualZeroOperands += p.operand.conceptualZerosUsed
      next.metrics.subtractions += 2
      next.metrics.additions += 1
      next.metrics.differenceWrites += 1
      syncMatrixZeroSums(next)
      next.currentOperation = {
        label: `Matrix diff D[${p.operand.row}][${p.operand.col}] = ${p.operand.resultDiff}`,
        formula: p.operand.formula,
        detail: p.operand.isSentinelCell
          ? "Zero-extended sentinel cell closing row/column prefix sums."
          : "Computed 2D discrete difference cell via inclusion-exclusion.",
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        `D[${p.operand.row}][${p.operand.col}] = ${p.operand.resultDiff}`,
        p.operand.formula,
      )
      return next
    }

    case "matrix.rectangle.started": {
      const p = event.payload
      next.phase = "applying_rectangle"
      next.activeRectangle = { ...p.rectangle }
      next.activeCornerMarkers = []
      next.activeMatrixCoord = [p.rectangle.r1, p.rectangle.c1]
      next.metrics.affectedElements += p.affectedCells
      next.currentOperation = {
        label: `Start rectangle (${p.rectangle.r1},${p.rectangle.c1})..(${p.rectangle.r2},${p.rectangle.c2}) (${p.rectangle.delta >= 0 ? "+" : ""}${p.rectangle.delta})`,
        formula: `(${p.rectangle.r2 - p.rectangle.r1 + 1} × ${p.rectangle.c2 - p.rectangle.c1 + 1} = ${p.affectedCells} cells)`,
        detail: "Applying four-corner updates in O(1) difference writes.",
      }
      return next
    }

    case "matrix.corner.updated": {
      const p = event.payload
      next.phase = "applying_rectangle"
      next.activeMatrixCoord = [p.corner.row, p.corner.col]
      next.matrixDifference[p.corner.row]![p.corner.col] = p.corner.after
      next.activeCornerMarkers = [
        ...next.activeCornerMarkers.filter((c) => c.role !== p.corner.role),
        { ...p.corner },
      ]
      next.metrics.differenceReads += 1
      next.metrics.boundaryReads += 1
      next.metrics.differenceWrites += 1
      next.metrics.boundaryWrites += 1
      if (p.corner.sign === "+") {
        next.metrics.additions += 1
      } else {
        next.metrics.subtractions += 1
      }
      next.matrixOutputIsCurrent = false
      syncMatrixZeroSums(next)
      next.currentOperation = {
        label: `Corner ${p.corner.label} (${p.corner.row},${p.corner.col})`,
        formula: `D[${p.corner.row}][${p.corner.col}] ${p.corner.sign}= ${p.delta} -> ${p.corner.after}`,
        detail: `${p.corner.before} -> ${p.corner.after}`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        next.currentOperation.label,
        next.currentOperation.formula ?? "",
      )
      return next
    }

    case "difference.matrix.rectangle.completed": {
      const p = event.payload
      next.phase = "update_applied"
      next.rectangleHistory.push({
        ...p.historyEntry,
        corners: p.historyEntry.corners.map((c) => ({ ...c })),
      })
      next.directMatrixOutput = p.directMatrix.map((row) => [...row])
      next.matrixOutputIsCurrent = p.matrixOutputIsCurrent
      next.currentOperation = {
        label: "Rectangle update committed (4 corners)",
        formula: p.historyEntry.corners
          .map((c) => `D[${c.row}][${c.col}]=${c.after}`)
          .join(" · "),
        detail: `Affected ${p.historyEntry.affectedCells} cells using 4 difference writes.`,
      }
      return next
    }

    case "matrix.reconstruction.cell-computed": {
      const p = event.payload
      next.phase = "reconstructing_matrix"
      next.activeMatrixCoord = [p.operand.row, p.operand.col]
      next.activeMatrixOperand = { ...p.operand }
      next.matrixOutput[p.operand.row]![p.operand.col] = p.operand.resultValue
      next.metrics.differenceReads += 1
      const prevReads =
        (p.operand.topValue !== null ? 1 : 0) +
        (p.operand.leftValue !== null ? 1 : 0) +
        (p.operand.diagonalValue !== null ? 1 : 0)
      next.metrics.outputReads += prevReads
      next.metrics.conceptualZeroOperands += 3 - prevReads
      next.metrics.additions += 2
      next.metrics.subtractions += 1
      next.metrics.outputWrites += 1
      next.currentOperation = {
        label: `Reconstruct A'[${p.operand.row}][${p.operand.col}] = ${p.operand.resultValue}`,
        formula: p.operand.formula,
        detail: `Recovered cell (${p.operand.row}, ${p.operand.col}) via 2D prefix inclusion-exclusion.`,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        `A'[${p.operand.row}][${p.operand.col}] = ${p.operand.resultValue}`,
        p.operand.formula,
      )
      return next
    }

    case "difference.result": {
      const p = event.payload
      next.phase = "completed"
      next.activeIndex = null
      next.activeReadIndices = []
      next.activeMatrixCoord = null
      if (p.difference) {
        next.difference = [...p.difference]
      }
      if (p.output) {
        next.output = [...p.output]
      }
      next.outputIsCurrent = p.outputIsCurrent
      if (p.directOutput) {
        next.directOutput = [...p.directOutput]
      }
      next.comparison = p.comparison ? { ...p.comparison } : null
      next.coverageResult = p.coverageResult
        ? {
            ...p.coverageResult,
            coverage: [...p.coverageResult.coverage],
            maximizingIndices: [...p.coverageResult.maximizingIndices],
            contiguousRegions: p.coverageResult.contiguousRegions.map((r) => ({ ...r })),
          }
        : null
      if (p.matrixDifference) {
        next.matrixDifference = p.matrixDifference.map((row) => [...row])
      }
      if (p.matrixOutput) {
        next.matrixOutput = p.matrixOutput.map((row) => [...row])
      }
      if (p.directMatrixOutput) {
        next.directMatrixOutput = p.directMatrixOutput.map((row) => [...row])
      }
      next.matrixOutputIsCurrent = p.matrixOutputIsCurrent
      syncClosedSignal(next)
      syncMatrixZeroSums(next)
      next.currentOperation = {
        label: "Completed Difference Array execution",
        formula: p.summaryFormula,
        detail: p.summaryDetail,
      }
      appendHistoryRow(
        next,
        event.stepIndex,
        next.phase,
        null,
        next.currentOperation.label,
        next.currentOperation.detail,
      )
      return next
    }

    default:
      return next
  }
}

export function reduceDifferenceArrayUniversalEvent(
  state: UniversalVisualizationState,
  event: ExecutionEvent,
): UniversalVisualizationState {
  const prevDiff =
    state.differenceArrayState ??
    createInitialDifferenceArrayState({
      values: state.items.map((item) => item.value),
    })
  const nextDiff = reduceDifferenceArrayEvent(prevDiff, event)

  const nextItems: ArrayItemState[] = nextDiff.original.map((value, idx) => ({
    id: nextDiff.items[idx]?.id ?? `da-${idx}`,
    value,
    initialIndex: idx,
  }))

  const activeIndices: number[] = []
  if (nextDiff.activeIndex !== null) {
    activeIndices.push(nextDiff.activeIndex)
  }

  return {
    ...state,
    items: nextItems,
    slots: nextItems.map((i) => ({ ...i })),
    activeIndices,
    activeRangeBounds: nextDiff.activeRange
      ? [nextDiff.activeRange[0], nextDiff.activeRange[1]]
      : null,
    differenceArrayState: nextDiff,
  }
}

export function syncDifferenceArrayUniversalSharedEvent(
  state: UniversalVisualizationState,
  _event: ExecutionEvent,
): UniversalVisualizationState {
  if (!state.differenceArrayState) return state
  return {
    ...state,
    differenceArrayState: cloneDifferenceArrayState(state.differenceArrayState),
  }
}

export function getDifferenceArrayMode(
  variant?: string,
  fallback: DifferenceArrayMode = "single-update",
): DifferenceArrayMode {
  switch (variant) {
    case "construction":
    case "reconstruction":
    case "single-update":
    case "multiple-updates":
    case "direct-comparison":
    case "boundary-cancellation":
    case "range-coverage":
    case "maximum-overlap":
    case "matrix-construction":
    case "matrix-update":
    case "matrix-reconstruction":
      return variant
    default:
      return fallback
  }
}

export function normalizeEndpointConvention(
  raw?: string,
): EndpointConvention {
  return raw === "half-open" ? "half-open" : "inclusive"
}

export type { DifferenceRepresentation, MatrixCornerDetail }
