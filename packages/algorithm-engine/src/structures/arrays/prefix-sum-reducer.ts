import type { ArrayItemState, UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  PrefixSumMode,
  PrefixRepresentation,
  PrefixSubarrayStrategy,
  PrefixSumVisualizationState,
  RangeQuerySpec,
  RectangleQuerySpec,
} from "./prefix-sum-state"

function buildDefaultInputVersion(
  mode: PrefixSumMode,
  representation: PrefixRepresentation,
  values: readonly number[],
  extra = "",
): string {
  return `${mode}:${representation}:[${values.join(",")}]:${extra}`
}

export function createInitialPrefixSumState(
  options: {
    mode?: PrefixSumMode
    representation?: PrefixRepresentation
    subarrayStrategy?: PrefixSubarrayStrategy
    values?: readonly number[]
    capacity?: number
    targetK?: number
    frequencyTarget?: number
    query?: RangeQuerySpec | null
    queries?: readonly RangeQuerySpec[]
    matrix?: readonly (readonly number[])[]
    rectangle?: RectangleQuerySpec | null
    inputVersion?: string
  } = {},
): PrefixSumVisualizationState {
  const mode = options.mode ?? "range-query"
  const representation = options.representation ?? "exclusive"
  const subarrayStrategy = options.subarrayStrategy ?? "optimized-map"
  const values = options.values ? [...options.values] : []
  const capacity = Math.max(values.length, options.capacity ?? values.length)
  const items: ArrayItemState[] = values.map((value, idx) => ({
    id: `ps-${idx}`,
    value,
    initialIndex: idx,
  }))

  const prefixLength =
    mode === "construction" ||
    mode === "range-query" ||
    mode === "multiple-queries" ||
    mode === "range-average" ||
    mode === "frequency-prefix" ||
    (mode === "subarray-sum" && subarrayStrategy === "quadratic-prefix")
      ? representation === "exclusive" ||
        mode === "frequency-prefix" ||
        subarrayStrategy === "quadratic-prefix"
        ? values.length + 1
        : values.length
      : 0

  const prefix: (number | null)[] = Array.from({ length: prefixLength }, () => null)
  const indicator: (0 | 1 | null)[] =
    mode === "frequency-prefix"
      ? Array.from({ length: values.length }, () => null)
      : []

  const matrixInput = options.matrix ? options.matrix.map((row) => [...row]) : []
  const matrixRows = matrixInput.length
  const matrixCols = matrixRows === 0 ? 0 : (matrixInput[0]?.length ?? 0)
  const matrixPrefix: (number | null)[][] =
    mode === "matrix-prefix"
      ? Array.from({ length: matrixRows + 1 }, () =>
          Array.from({ length: matrixCols + 1 }, () => null),
        )
      : []

  const versionExtra =
    mode === "frequency-prefix"
      ? String(options.frequencyTarget ?? 0)
      : mode === "subarray-sum"
        ? `${subarrayStrategy}:${options.targetK ?? 0}`
        : mode === "matrix-prefix"
          ? JSON.stringify(matrixInput)
          : ""

  return {
    mode,
    representation,
    subarrayStrategy,
    inputVersion:
      options.inputVersion ??
      buildDefaultInputVersion(mode, representation, values, versionExtra),
    reusedSnapshot: false,
    input: values,
    items,
    logicalLength: values.length,
    capacity,
    prefix,
    builtSnapshot: null,
    indicator,
    frequencyTarget: options.frequencyTarget ?? null,
    targetK: options.targetK ?? null,
    runningSum: null,
    requiredPrefix: null,
    frequencyEntries: [],
    matchesAdded: 0,
    totalMatches: 0,
    subarrayRows: [],
    matchingRanges: [],
    quadraticRange: null,
    phase: "initial",
    activeInputIndex: null,
    activePrefixIndex: null,
    leftOperand: null,
    rightOperand: null,
    activeQuery: options.query ?? options.queries?.[0] ?? null,
    activeQueryResult: null,
    queryHistory: [],
    matrixInput,
    matrixRows,
    matrixCols,
    matrixPrefix,
    matrixSnapshot: null,
    activeMatrixCell: null,
    matrixOperandCells: [],
    activeRectangle: options.rectangle ?? null,
    rectangleResult: null,
    constructionMetrics: {
      inputReads: 0,
      prefixReads: 0,
      additions: 0,
      subtractions: 0,
      prefixWrites: 0,
      sentinelWrites: 0,
      initializationWrites: 0,
      allocatedSlots: 0,
    },
    queryMetrics: {
      prefixReads: 0,
      inputReads: 0,
      additions: 0,
      subtractions: 0,
      divisions: 0,
      completedQueries: 0,
    },
    subarrayMetrics: {
      inputReads: 0,
      runningAdditions: 0,
      requiredSubtractions: 0,
      matchLookups: 0,
      updateLookups: 0,
      frequencyWrites: 0,
      frequencyIncrements: 0,
      resultAdditions: 0,
      distinctPrefixKeys: 0,
      matchesCounted: 0,
      quadraticCandidates: 0,
    },
    lastOperationDetails: null,
    history: [],
    result: null,
  }
}

export function clonePrefixSumState(
  state: PrefixSumVisualizationState | null,
): PrefixSumVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    input: [...state.input],
    items: state.items.map((it) => ({ ...it })),
    prefix: [...state.prefix],
    builtSnapshot: state.builtSnapshot
      ? { ...state.builtSnapshot, prefix: [...state.builtSnapshot.prefix] }
      : null,
    indicator: [...state.indicator],
    frequencyEntries: state.frequencyEntries.map(([k, v]) => [k, v]),
    subarrayRows: state.subarrayRows.map((r) => ({ ...r })),
    matchingRanges: state.matchingRanges.map(([l, r]) => [l, r]),
    quadraticRange: state.quadraticRange ? [...state.quadraticRange] : null,
    leftOperand: state.leftOperand ? { ...state.leftOperand } : null,
    rightOperand: state.rightOperand ? { ...state.rightOperand } : null,
    activeQuery: state.activeQuery ? { ...state.activeQuery } : null,
    activeQueryResult: state.activeQueryResult
      ? { ...state.activeQueryResult }
      : null,
    queryHistory: state.queryHistory.map((q) => ({ ...q })),
    matrixInput: state.matrixInput.map((row) => [...row]),
    matrixPrefix: state.matrixPrefix.map((row) => [...row]),
    matrixSnapshot: state.matrixSnapshot
      ? {
          ...state.matrixSnapshot,
          prefix: state.matrixSnapshot.prefix.map((row) => [...row]),
        }
      : null,
    activeMatrixCell: state.activeMatrixCell
      ? [...state.activeMatrixCell]
      : null,
    matrixOperandCells: state.matrixOperandCells.map((cell) => ({ ...cell })),
    activeRectangle: state.activeRectangle ? { ...state.activeRectangle } : null,
    rectangleResult: state.rectangleResult
      ? {
          ...state.rectangleResult,
          operands: state.rectangleResult.operands.map((o) => ({ ...o })),
        }
      : null,
    constructionMetrics: { ...state.constructionMetrics },
    queryMetrics: { ...state.queryMetrics },
    subarrayMetrics: { ...state.subarrayMetrics },
    lastOperationDetails: state.lastOperationDetails
      ? { ...state.lastOperationDetails }
      : null,
    history: state.history.map((h) => ({ ...h })),
    result: state.result
      ? {
          ...state.result,
          builtPrefix: [...state.result.builtPrefix],
          queryResults: state.result.queryResults.map((q) => ({ ...q })),
          matrixPrefix: state.result.matrixPrefix
            ? state.result.matrixPrefix.map((row) => [...row])
            : null,
          rectangleResult: state.result.rectangleResult
            ? {
                ...state.result.rectangleResult,
                operands: state.result.rectangleResult.operands.map((o) => ({
                  ...o,
                })),
              }
            : null,
        }
      : null,
  }
}

export function reducePrefixSumEvent(
  current: PrefixSumVisualizationState | null,
  event: ExecutionEvent,
): PrefixSumVisualizationState | null {
  switch (event.type) {
    case "prefix.initialized": {
      const p = event.payload
      const next = createInitialPrefixSumState({
        mode: p.mode,
        representation: p.representation,
        subarrayStrategy: p.subarrayStrategy,
        values: p.input,
        capacity: p.capacity,
        targetK: p.targetK ?? undefined,
        frequencyTarget: p.frequencyTarget ?? undefined,
        matrix: p.matrixInput ?? undefined,
        inputVersion: p.inputVersion,
      })
      next.reusedSnapshot = p.reusedSnapshot
      if (p.prefilledPrefix) {
        next.prefix = [...p.prefilledPrefix]
        next.builtSnapshot = {
          inputVersion: p.inputVersion,
          representation: p.representation,
          logicalLength: p.input.length,
          prefix: [...p.prefilledPrefix],
        }
      }
      if (p.prefilledMatrixPrefix) {
        next.matrixPrefix = p.prefilledMatrixPrefix.map((row) => [...row])
        next.matrixSnapshot = {
          inputVersion: p.inputVersion,
          rows: p.matrixInput?.length ?? 0,
          cols: p.matrixInput?.[0]?.length ?? 0,
          prefix: p.prefilledMatrixPrefix.map((row) => [...row]),
        }
      }
      next.constructionMetrics.allocatedSlots = p.allocatedSlots
      next.constructionMetrics.initializationWrites = p.initializationWrites
      next.constructionMetrics.sentinelWrites = p.sentinelWrites
      next.constructionMetrics.prefixWrites = p.initialPrefixWrites
      if (p.representation === "exclusive" && next.prefix.length > 0 && !p.prefilledPrefix) {
        next.prefix[0] = 0
      }
      if (p.mode === "matrix-prefix" && next.matrixPrefix.length > 0 && !p.prefilledMatrixPrefix) {
        for (let r = 0; r < next.matrixPrefix.length; r++) {
          for (let c = 0; c < (next.matrixPrefix[r]?.length ?? 0); c++) {
            next.matrixPrefix[r]![c] = 0
          }
        }
      }
      next.lastOperationDetails = {
        label: "Initialized prefix workspace",
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: next.phase,
        inputIndex: null,
        prefixIndex: p.sentinelWrites > 0 ? 0 : null,
        operation: "init",
        explanation: event.explanation.summary,
      })
      return next
    }
    case "prefix.construction.started": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      next.phase =
        next.mode === "frequency-prefix"
          ? "building_frequency"
          : next.mode === "matrix-prefix"
            ? "building_matrix"
            : "building_prefix"
      next.lastOperationDetails = {
        label: "Started construction",
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: next.phase,
        inputIndex: null,
        prefixIndex: null,
        operation: "build.start",
        explanation: event.explanation.summary,
      })
      return next
    }
    case "prefix.value.computed": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.phase =
        next.mode === "frequency-prefix" ? "building_frequency" : "building_prefix"
      next.activeInputIndex = p.inputIndex
      next.activePrefixIndex = p.prefixIndex
      next.runningSum = p.writtenValue
      next.leftOperand =
        p.previousPrefixIndex !== null && p.previousPrefixValue !== null
          ? { index: p.previousPrefixIndex, value: p.previousPrefixValue }
          : null
      next.rightOperand = { index: p.inputIndex, value: p.inputValue }
      next.prefix[p.prefixIndex] = p.writtenValue
      next.constructionMetrics.inputReads += p.inputReadsDelta
      next.constructionMetrics.prefixReads += p.prefixReadsDelta
      next.constructionMetrics.additions += p.additionsDelta
      next.constructionMetrics.prefixWrites += p.prefixWritesDelta
      next.lastOperationDetails = {
        label: `Write P[${p.prefixIndex}]`,
        formula: p.formula,
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: next.phase,
        inputIndex: p.inputIndex,
        prefixIndex: p.prefixIndex,
        operation: `P[${p.prefixIndex}]=${p.writtenValue}`,
        explanation: event.explanation.summary,
      })
      return next
    }
    case "prefix.construction.completed": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      next.phase = "prefix_built"
      next.activeInputIndex = null
      next.activePrefixIndex = null
      next.builtSnapshot = {
        inputVersion: next.inputVersion,
        representation: next.representation,
        logicalLength: next.logicalLength,
        prefix: [...event.payload.prefix],
      }
      next.prefix = [...event.payload.prefix]
      next.lastOperationDetails = {
        label: "Prefix built",
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: "prefix_built",
        inputIndex: null,
        prefixIndex: null,
        operation: "build.done",
        explanation: event.explanation.summary,
      })
      return next
    }
    case "prefix.query.started": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      next.phase = "querying_range"
      next.activeQuery = { ...event.payload.query }
      next.leftOperand = null
      next.rightOperand = null
      next.lastOperationDetails = {
        label: `Query [${event.payload.query.left}, ${event.payload.query.right}]`,
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: "querying_range",
        inputIndex: event.payload.query.left,
        prefixIndex: null,
        operation: `q[${event.payload.query.left}..${event.payload.query.right}]`,
        explanation: event.explanation.summary,
      })
      return next
    }
    case "prefix.query.operand-read": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.activePrefixIndex = p.prefixIndex
      if (p.side === "right") {
        next.rightOperand = { index: p.prefixIndex, value: p.value }
      } else {
        next.leftOperand = { index: p.prefixIndex, value: p.value }
      }
      next.queryMetrics.prefixReads += 1
      next.lastOperationDetails = {
        label: `Read P[${p.prefixIndex}]`,
        formula: `P[${p.prefixIndex}] = ${p.value}`,
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: "querying_range",
        inputIndex: null,
        prefixIndex: p.prefixIndex,
        operation: `read P[${p.prefixIndex}]`,
        explanation: event.explanation.summary,
      })
      return next
    }
    case "prefix.query.subtracted": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.queryMetrics.subtractions += p.subtractionsDelta
      next.queryMetrics.additions += p.additionsDelta
      next.queryMetrics.divisions += p.divisionsDelta
      next.lastOperationDetails = {
        label: "Range arithmetic",
        formula: p.formula,
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: "querying_range",
        inputIndex: null,
        prefixIndex: null,
        operation: "subtract",
        explanation: event.explanation.summary,
      })
      return next
    }
    case "prefix.query.completed": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const res = { ...event.payload.result }
      next.phase = "query_completed"
      next.activeQueryResult = res
      next.queryHistory.push(res)
      next.queryMetrics.completedQueries += 1
      next.lastOperationDetails = {
        label: `Range sum = ${res.sum}`,
        formula: res.formulaText,
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: "query_completed",
        inputIndex: res.left,
        prefixIndex: res.right,
        operation: `sum=${res.sum}`,
        explanation: event.explanation.summary,
      })
      return next
    }
    case "prefix.snapshot.invalidated": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      next.phase = "invalidated"
      next.builtSnapshot = null
      next.lastOperationDetails = {
        label: "Snapshot invalidated",
        detail: event.explanation.summary,
      }
      return next
    }
    case "frequency.indicator.computed": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.phase = "building_frequency"
      next.activeInputIndex = p.inputIndex
      next.indicator[p.inputIndex] = p.indicatorValue
      next.lastOperationDetails = {
        label: `Indicator(${p.inputValue} == ${p.target}) = ${p.indicatorValue}`,
        detail: event.explanation.summary,
      }
      return next
    }
    case "frequency.lookup.completed": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.phase = "counting_subarrays"
      next.activeInputIndex = p.inputIndex
      next.runningSum = p.runningPrefix
      next.requiredPrefix = p.requiredPrefix
      next.subarrayMetrics.matchLookups += p.matchLookupsDelta
      next.subarrayMetrics.updateLookups += p.updateLookupsDelta
      next.lastOperationDetails = {
        label: `Map lookup [${p.key}] = ${p.countFound}`,
        formula: p.formula,
        detail: event.explanation.summary,
      }
      return next
    }
    case "frequency.updated": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.frequencyEntries = p.entries.map(([k, v]) => [k, v])
      next.subarrayMetrics.frequencyWrites += p.frequencyWritesDelta
      next.subarrayMetrics.frequencyIncrements += p.frequencyIncrementsDelta
      next.subarrayMetrics.distinctPrefixKeys = next.frequencyEntries.length
      next.lastOperationDetails = {
        label: `freq[${p.key}] = ${p.newCount}`,
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: "counting_subarrays",
        inputIndex: p.inputIndex,
        prefixIndex: null,
        operation: `map[${p.key}]=${p.newCount}`,
        explanation: event.explanation.summary,
      })
      return next
    }
    case "subarray.required-prefix.computed": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.phase = "counting_subarrays"
      next.activeInputIndex = p.inputIndex
      next.runningSum = p.runningPrefix
      next.requiredPrefix = p.requiredPrefix
      next.subarrayMetrics.inputReads += p.inputReadsDelta
      next.subarrayMetrics.runningAdditions += p.runningAdditionsDelta
      next.subarrayMetrics.requiredSubtractions += p.requiredSubtractionsDelta
      next.lastOperationDetails = {
        label: "Required prefix",
        formula: `${p.runningPrefix} - (${p.targetK}) = ${p.requiredPrefix}`,
        detail: event.explanation.summary,
      }
      return next
    }
    case "subarray.matches.added": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.phase = "counting_subarrays"
      next.matchesAdded = p.matchesAdded
      next.totalMatches = p.totalMatches
      next.subarrayMetrics.matchesCounted = p.totalMatches
      next.subarrayMetrics.resultAdditions += p.resultAdditionsDelta
      next.subarrayMetrics.quadraticCandidates += p.quadraticCandidatesDelta
      if (p.quadraticRange) {
        next.quadraticRange = [...p.quadraticRange]
      }
      if (p.row) {
        next.subarrayRows.push({ ...p.row })
      }
      if (p.newRanges && p.newRanges.length > 0) {
        next.matchingRanges = [
          ...next.matchingRanges,
          ...p.newRanges.map(([l, r]): [number, number] => [l, r]),
        ]
      }
      next.lastOperationDetails = {
        label: `Matches +${p.matchesAdded} (total ${p.totalMatches})`,
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: "counting_subarrays",
        inputIndex: p.row?.index ?? current.activeInputIndex,
        prefixIndex: null,
        operation: `match+${p.matchesAdded}=${p.totalMatches}`,
        explanation: event.explanation.summary,
      })
      return next
    }
    case "matrix.prefix.cell-computed": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.phase = "building_matrix"
      next.activeMatrixCell = [p.prefixRow, p.prefixCol]
      next.matrixPrefix[p.prefixRow]![p.prefixCol] = p.value
      next.matrixOperandCells = [
        {
          row: p.prefixRow - 1,
          col: p.prefixCol,
          role: "above",
          sign: "+",
          value: p.above,
        },
        {
          row: p.prefixRow,
          col: p.prefixCol - 1,
          role: "left",
          sign: "+",
          value: p.left,
        },
        {
          row: p.prefixRow - 1,
          col: p.prefixCol - 1,
          role: "overlap",
          sign: "-",
          value: p.overlap,
        },
      ]
      next.constructionMetrics.inputReads += 1
      next.constructionMetrics.prefixReads += 3
      next.constructionMetrics.additions += 2
      next.constructionMetrics.subtractions += 1
      next.constructionMetrics.prefixWrites += 1
      next.lastOperationDetails = {
        label: `P[${p.prefixRow}][${p.prefixCol}] = ${p.value}`,
        formula: p.formula,
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: "building_matrix",
        inputIndex: p.inputRow * next.matrixCols + p.inputCol,
        prefixIndex: p.prefixRow * (next.matrixCols + 1) + p.prefixCol,
        operation: `P[${p.prefixRow}][${p.prefixCol}]=${p.value}`,
        explanation: event.explanation.summary,
      })
      return next
    }
    case "matrix.rectangle.operand-read": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const p = event.payload
      next.phase = "querying_rectangle"
      next.activeRectangle = { ...p.rectangle }
      next.activeMatrixCell = [p.row, p.col]
      next.matrixOperandCells = [
        ...next.matrixOperandCells.filter((c) => c.role !== p.role),
        {
          row: p.row,
          col: p.col,
          role: p.role,
          sign: p.sign,
          value: p.value,
        },
      ]
      next.queryMetrics.prefixReads += 1
      next.lastOperationDetails = {
        label: `Read P[${p.row}][${p.col}] (${p.sign}${p.value})`,
        formula: `${p.label} = ${p.value}`,
        detail: event.explanation.summary,
      }
      return next
    }
    case "matrix.rectangle.completed": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      const res = {
        ...event.payload.result,
        operands: event.payload.result.operands.map((o) => ({ ...o })),
      }
      next.phase = "completed"
      next.rectangleResult = res
      next.queryMetrics.subtractions += res.subtractions
      next.queryMetrics.additions += res.additions
      next.queryMetrics.completedQueries += 1
      next.lastOperationDetails = {
        label: `Rectangle sum = ${res.sum}`,
        formula: res.formulaText,
        detail: event.explanation.summary,
      }
      next.history.push({
        stepIndex: event.stepIndex,
        phase: "completed",
        inputIndex: null,
        prefixIndex: null,
        operation: `rect=${res.sum}`,
        explanation: event.explanation.summary,
      })
      return next
    }
    case "prefix.result": {
      if (!current) return null
      const next = clonePrefixSumState(current)!
      next.phase = "completed"
      next.activeInputIndex = null
      next.activePrefixIndex = null
      if (event.payload.summary.matrixPrefix) {
        next.matrixSnapshot = {
          inputVersion: next.inputVersion,
          rows: next.matrixRows,
          cols: next.matrixCols,
          prefix: event.payload.summary.matrixPrefix.map((row) => [...row]),
        }
      }
      next.result = {
        ...event.payload.summary,
        builtPrefix: [...event.payload.summary.builtPrefix],
        queryResults: event.payload.summary.queryResults.map((q) => ({ ...q })),
        matrixPrefix: event.payload.summary.matrixPrefix
          ? event.payload.summary.matrixPrefix.map((row) => [...row])
          : null,
        rectangleResult: event.payload.summary.rectangleResult
          ? {
              ...event.payload.summary.rectangleResult,
              operands: event.payload.summary.rectangleResult.operands.map(
                (o) => ({ ...o }),
              ),
            }
          : null,
      }
      next.lastOperationDetails = {
        label: "Prefix computation completed",
        detail: event.explanation.summary,
      }
      return next
    }
    default:
      return null
  }
}

export function syncPrefixSumSharedEvent(
  current: PrefixSumVisualizationState | null,
  event: ExecutionEvent,
): PrefixSumVisualizationState | null {
  if (!current) return null
  if (event.type === "execution.completed") {
    const next = clonePrefixSumState(current)!
    next.phase = "completed"
    return next
  }
  return null
}

export function reducePrefixSumUniversalEvent(
  state: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  if (event.type === "prefix.initialized") {
    const updated = reducePrefixSumEvent(state.prefixSumState, event)
    if (updated) {
      state.prefixSumState = updated
      state.items = [...updated.items]
      state.slots = updated.items.map((el) => ({ ...el }))
      return true
    }
    return false
  }
  if (!state.prefixSumState) return false
  const updated = reducePrefixSumEvent(state.prefixSumState, event)
  if (!updated) return false
  state.prefixSumState = updated
  if (updated.activeInputIndex !== null) {
    state.activeIndices = [updated.activeInputIndex]
  } else {
    state.activeIndices = []
  }
  if (updated.activeQueryResult) {
    state.activeRangeBounds = [
      updated.activeQueryResult.left,
      updated.activeQueryResult.right,
    ]
  } else if (updated.activeQuery) {
    state.activeRangeBounds = [updated.activeQuery.left, updated.activeQuery.right]
  }
  return true
}

export function syncPrefixSumUniversalSharedEvent(
  state: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  if (!state.prefixSumState) return
  const updated = syncPrefixSumSharedEvent(state.prefixSumState, event)
  if (updated) {
    state.prefixSumState = updated
  }
}
