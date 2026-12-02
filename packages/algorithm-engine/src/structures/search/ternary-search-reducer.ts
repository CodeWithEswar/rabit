import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  TernarySearchMode,
  TernarySearchResult,
  TernarySearchVisualizationState,
} from "./ternary-search-state"

export function createInitialTernarySearchState(params: {
  target: number
  mode: TernarySearchMode
  arrayLength: number
}): TernarySearchVisualizationState {
  const n = params.arrayLength
  return {
    target: params.target,
    mode: params.mode,
    arrayLength: n,
    phase: "ready",
    iteration: 0,
    low: 0,
    high: n - 1,
    third: null,
    mid1: null,
    mid2: null,
    activeProbe: null,
    activeProbeIndex: null,
    cachedValue1: null,
    cachedValue2: null,
    midpointsCoincide: false,
    secondProbeSkipped: false,
    activeRange: n > 0 ? [0, n - 1] : null,
    partitions: {
      left: null,
      middle: null,
      right: null,
      leftCount: 0,
      middleCount: 0,
      rightCount: 0,
    },
    lastDecision: null,
    comparisonText: null,
    isFirstOccurrenceContinuation: false,
    eliminatedIndices: [],
    inspectedIndices: [],
    uniqueInspectedIndices: [],
    provisionalMatchIndex: null,
    terminationReason: null,
    result: null,
    comparisonPaths: [],
    partitionHistory: [],
    history: [],
  }
}

export function cloneTernarySearchState(
  state: TernarySearchVisualizationState | null,
): TernarySearchVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    activeRange: state.activeRange
      ? ([...state.activeRange] as [number, number])
      : null,
    partitions: {
      left: state.partitions.left
        ? ([...state.partitions.left] as [number, number])
        : null,
      middle: state.partitions.middle
        ? ([...state.partitions.middle] as [number, number])
        : null,
      right: state.partitions.right
        ? ([...state.partitions.right] as [number, number])
        : null,
      leftCount: state.partitions.leftCount,
      middleCount: state.partitions.middleCount,
      rightCount: state.partitions.rightCount,
    },
    eliminatedIndices: [...state.eliminatedIndices],
    inspectedIndices: [...state.inspectedIndices],
    uniqueInspectedIndices: [...state.uniqueInspectedIndices],
    result: state.result ? { ...state.result } : null,
    comparisonPaths: state.comparisonPaths.map((p) => ({ ...p })),
    partitionHistory: state.partitionHistory.map((p) => ({ ...p })),
    history: state.history.map((h) => ({ ...h })),
  }
}

function setVariable(
  next: UniversalVisualizationState,
  name: string,
  value: number | string | null,
  valueType: "number" | "string" | "null",
) {
  const prev = next.variables[name]
  next.variables[name] = {
    name,
    value,
    valueType,
    previousValue: prev?.value,
    scope: "search",
  }
}

function syncVariables(next: UniversalVisualizationState) {
  const ts = next.ternarySearchState
  if (!ts) return
  setVariable(next, "n", ts.arrayLength, "number")
  setVariable(next, "target", ts.target, "number")
  setVariable(next, "mode", ts.mode, "string")
  setVariable(next, "low", ts.low, "number")
  setVariable(next, "high", ts.high, "number")
  setVariable(next, "third", ts.third, ts.third !== null ? "number" : "null")
  setVariable(next, "mid1", ts.mid1, ts.mid1 !== null ? "number" : "null")
  setVariable(next, "mid2", ts.mid2, ts.mid2 !== null ? "number" : "null")
  setVariable(
    next,
    "value1",
    ts.cachedValue1,
    ts.cachedValue1 !== null ? "number" : "null",
  )
  setVariable(
    next,
    "value2",
    ts.cachedValue2,
    ts.cachedValue2 !== null ? "number" : "null",
  )
  setVariable(
    next,
    "result",
    ts.provisionalMatchIndex ?? ts.result?.index ?? -1,
    "number",
  )
}

function syncActiveBoundsAndPointers(next: UniversalVisualizationState) {
  const ts = next.ternarySearchState
  if (!ts) return
  next.activeRangeBounds =
    ts.low <= ts.high && ts.arrayLength > 0 ? [ts.low, ts.high] : null
  next.activeMidpoint = ts.activeProbeIndex ?? ts.mid1
  next.pointers = {}
  if (ts.arrayLength > 0 && ts.low <= ts.high) {
    next.pointers.low = {
      name: "low",
      index: ts.low,
      role: "boundary",
    }
    next.pointers.high = {
      name: "high",
      index: ts.high,
      role: "boundary",
    }
  }
  if (ts.mid1 !== null) {
    next.pointers.mid1 = {
      name: "mid1",
      index: ts.mid1,
      role: ts.activeProbe === "mid1" ? "primary" : "pivot",
    }
  }
  if (ts.mid2 !== null && !ts.midpointsCoincide) {
    next.pointers.mid2 = {
      name: "mid2",
      index: ts.mid2,
      role: ts.activeProbe === "mid2" ? "primary" : "secondary",
    }
  }
}

export function reduceTernarySearchEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const ts = next.ternarySearchState
  if (!ts) return false

  switch (event.type) {
    case "search.started":
      if (
        event.payload.mode === "any-match" ||
        event.payload.mode === "first-occurrence"
      ) {
        ts.target = event.payload.target
        ts.mode = event.payload.mode
        ts.arrayLength = event.payload.elementCount
        ts.low = 0
        ts.high = event.payload.elementCount - 1
        ts.activeRange =
          event.payload.elementCount > 0
            ? [0, event.payload.elementCount - 1]
            : null
        syncVariables(next)
        syncActiveBoundsAndPointers(next)
        return true
      }
      return false

    case "ternary.iteration_started":
      ts.phase = "calculating-midpoints"
      ts.iteration = event.payload.iteration
      ts.low = event.payload.low
      ts.high = event.payload.high
      ts.activeRange =
        event.payload.low <= event.payload.high
          ? [event.payload.low, event.payload.high]
          : null
      ts.cachedValue1 = null
      ts.cachedValue2 = null
      ts.activeProbe = null
      ts.activeProbeIndex = null
      ts.secondProbeSkipped = false
      ts.lastDecision = null
      ts.comparisonText = null
      syncVariables(next)
      syncActiveBoundsAndPointers(next)
      return true

    case "ternary.third_calculated":
      ts.phase = "calculating-midpoints"
      ts.third = event.payload.third
      syncVariables(next)
      return true

    case "ternary.midpoints_calculated":
      ts.phase = "calculating-midpoints"
      ts.third = event.payload.third
      ts.mid1 = event.payload.mid1
      ts.mid2 = event.payload.mid2
      ts.midpointsCoincide = event.payload.midpointsCoincide
      ts.partitions = {
        left: event.payload.left
          ? ([...event.payload.left] as [number, number])
          : null,
        middle: event.payload.middle
          ? ([...event.payload.middle] as [number, number])
          : null,
        right: event.payload.right
          ? ([...event.payload.right] as [number, number])
          : null,
        leftCount: event.payload.left
          ? event.payload.left[1] - event.payload.left[0] + 1
          : 0,
        middleCount: event.payload.middle
          ? event.payload.middle[1] - event.payload.middle[0] + 1
          : 0,
        rightCount: event.payload.right
          ? event.payload.right[1] - event.payload.right[0] + 1
          : 0,
      }
      ts.history.push({
        id: `ts-mid-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "midpoints",
        index: event.payload.mid1,
        value: null,
        summary: `Iter ${event.payload.iteration}: M1 = ${event.payload.mid1}, M2 = ${event.payload.mid2} (third = ${event.payload.third})`,
        detail: event.explanation.summary,
      })
      syncVariables(next)
      syncActiveBoundsAndPointers(next)
      return true

    case "ternary.first_probe_selected":
      ts.phase = "checking-first-midpoint"
      ts.activeProbe = "mid1"
      ts.activeProbeIndex = event.payload.mid1
      next.activeIndices = [event.payload.mid1]
      syncVariables(next)
      syncActiveBoundsAndPointers(next)
      return true

    case "ternary.second_probe_selected":
      ts.phase = "checking-second-midpoint"
      ts.activeProbe = "mid2"
      ts.activeProbeIndex = event.payload.mid2
      next.activeIndices = [event.payload.mid2]
      syncVariables(next)
      syncActiveBoundsAndPointers(next)
      return true

    case "ternary.second_probe_skipped":
      ts.secondProbeSkipped = true
      if (event.payload.reason === "midpoints-coincide") {
        ts.lastDecision = "coinciding-stop"
      }
      ts.history.push({
        id: `ts-skip-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "probe",
        index: event.payload.mid1,
        value: null,
        summary:
          event.payload.reason === "midpoints-coincide"
            ? `M1 === M2 === ${event.payload.mid1}: skip duplicate read`
            : `Matched M1 at [${event.payload.mid1}]: skip M2`,
        detail: event.explanation.summary,
      })
      return true

    case "ternary.partition_selected": {
      ts.phase = "selecting-partition"
      ts.lastDecision = event.payload.decision
      ts.comparisonText = event.explanation.summary
      ts.isFirstOccurrenceContinuation =
        event.payload.decision === "first-occurrence-left"

      const decisionLabel =
        event.payload.decision === "left"
          ? "Left"
          : event.payload.decision === "middle"
            ? "Middle"
            : event.payload.decision === "right"
              ? "Right"
              : event.payload.decision === "first-occurrence-left"
                ? "Continue left"
                : event.payload.decision === "coinciding-stop"
                  ? "Stop"
                  : "Match"

      ts.partitionHistory.push({
        id: `ts-ph-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        iteration: event.payload.iteration,
        low: ts.low,
        high: ts.high,
        mid1: event.payload.mid1,
        mid2: event.payload.mid2,
        decision: decisionLabel,
      })

      ts.history.push({
        id: `ts-part-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "partition",
        index: event.payload.mid1,
        value: null,
        summary: `Iter ${event.payload.iteration}: ${decisionLabel} -> [${event.payload.nextLow}, ${event.payload.nextHigh}]`,
        detail: event.explanation.summary,
      })
      return true
    }

    case "search.range_eliminated": {
      const merged = new Set([
        ...ts.eliminatedIndices,
        ...event.payload.eliminatedIndices,
      ])
      ts.eliminatedIndices = Array.from(merged).sort((a, b) => a - b)
      return true
    }

    case "search.boundaries_updated":
      ts.phase = "updating-boundaries"
      ts.low = event.payload.low
      ts.high = event.payload.high
      ts.comparisonText = event.payload.outcomeText
      ts.activeRange =
        event.payload.low <= event.payload.high
          ? [event.payload.low, event.payload.high]
          : null
      if (event.payload.low > event.payload.high) {
        ts.partitions = {
          left: null,
          middle: null,
          right: null,
          leftCount: 0,
          middleCount: 0,
          rightCount: 0,
        }
      }
      ts.history.push({
        id: `ts-bnd-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "boundary",
        index: null,
        value: null,
        summary: `Bounds [${event.payload.low}, ${event.payload.high}] (${Math.max(0, event.payload.high - event.payload.low + 1)} remaining)`,
        detail: event.payload.outcomeText,
      })
      syncVariables(next)
      syncActiveBoundsAndPointers(next)
      return true

    case "search.match_found":
      ts.phase = "recording-match"
      ts.provisionalMatchIndex = event.payload.index
      next.activeIndices = [event.payload.index]
      syncVariables(next)
      return true

    case "search.early_exit":
      next.earlyExited = true
      next.activeIndices = [event.payload.matchedIndex]
      return true

    case "search.range_exhausted":
      ts.activeProbe = null
      ts.activeProbeIndex = null
      next.activeIndices = []
      return true

    case "search.best_match_updated":
      ts.phase = "recording-match"
      ts.provisionalMatchIndex = event.payload.candidateIndex
      ts.history.push({
        id: `ts-best-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "match",
        index: event.payload.candidateIndex,
        value: event.payload.value,
        summary: `Match recorded at [${event.payload.candidateIndex}] = ${event.payload.value}`,
        detail: event.explanation.summary,
      })
      syncVariables(next)
      return true

    case "ternary.iteration_completed":
      return true

    case "search.result_returned":
      if (
        event.payload.mode === "any-match" ||
        event.payload.mode === "first-occurrence"
      ) {
        ts.phase = "completed"
        ts.result = event.payload.result as TernarySearchResult
        ts.terminationReason = ts.result.terminationReason
        ts.activeProbe = null
        ts.activeProbeIndex = null
        ts.history.push({
          id: `ts-res-${event.stepIndex}`,
          stepIndex: event.stepIndex,
          stage: "result",
          index: ts.result.index >= 0 ? ts.result.index : null,
          value: ts.result.index >= 0 ? ts.target : null,
          summary: ts.result.found
            ? `Found target ${ts.target} at [${ts.result.index}]`
            : `Target ${ts.target} absent (-1)`,
          detail: event.explanation.summary,
        })
        syncVariables(next)
        return true
      }
      return false

    default:
      return false
  }
}

export function syncTernarySearchSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  const ts = next.ternarySearchState
  if (!ts) return

  if (event.type === "element.read") {
    const idx = event.payload.index
    ts.inspectedIndices.push(idx)
    if (!ts.uniqueInspectedIndices.includes(idx)) {
      ts.uniqueInspectedIndices.push(idx)
    }
    if (ts.activeProbe === "mid1") {
      ts.cachedValue1 = event.payload.value
    } else if (ts.activeProbe === "mid2") {
      ts.cachedValue2 = event.payload.value
    }
    ts.history.push({
      id: `ts-read-${event.stepIndex}`,
      stepIndex: event.stepIndex,
      stage: "probe",
      index: idx,
      value: event.payload.value,
      summary: `Read ${ts.activeProbe === "mid2" ? "M2" : "M1"} a[${idx}] = ${event.payload.value}`,
      detail: event.explanation.summary,
    })
    syncVariables(next)
  } else if (event.type === "element.compare") {
    const idx = event.payload.leftIndex
    const val = event.payload.leftValue
    ts.comparisonText = event.explanation.summary
    ts.comparisonPaths.push({
      id: `ts-cmp-${event.stepIndex}`,
      iteration: ts.iteration,
      index: idx,
      role: idx === ts.mid2 && !ts.midpointsCoincide ? "mid2" : "mid1",
      value: val,
      outcome:
        event.payload.outcome === "eq"
          ? "equal"
          : event.payload.outcome === "lt"
            ? "less"
            : "greater",
    })
  } else if (event.type === "execution.completed") {
    ts.phase = "completed"
    ts.activeProbe = null
    ts.activeProbeIndex = null
  }
}
