import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  FibonacciSearchMode,
  FibonacciSearchResult,
  FibonacciSearchVisualizationState,
} from "./fibonacci-search-state"

export function createInitialFibonacciSearchState(params: {
  target: number
  mode: FibonacciSearchMode
  arrayLength: number
}): FibonacciSearchVisualizationState {
  return {
    target: params.target,
    mode: params.mode,
    arrayLength: params.arrayLength,
    phase: "ready",
    sequence: [0, 1, 1],
    generationSteps: [],
    fibM2: 0,
    fibM1: 1,
    fibM: 1,
    initialFibM: 1,
    offset: -1,
    activeRange: params.arrayLength > 0 ? [0, params.arrayLength - 1] : null,
    currentProbe: null,
    lastDirection: null,
    comparisonText: null,
    finalCandidateIndex: null,
    finalCandidateValue: null,
    finalCandidateSkippedReason: null,
    inspectedIndices: [],
    uniqueInspectedIndices: [],
    eliminatedIndices: [],
    bestMatchIndex: null,
    terminationReason: null,
    result: null,
    partitionHistory: [],
    history: [],
  }
}

export function cloneFibonacciSearchState(
  state: FibonacciSearchVisualizationState | null,
): FibonacciSearchVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    sequence: [...state.sequence],
    generationSteps: state.generationSteps.map((s) => ({ ...s })),
    activeRange: state.activeRange
      ? ([...state.activeRange] as [number, number])
      : null,
    currentProbe: state.currentProbe ? { ...state.currentProbe } : null,
    inspectedIndices: [...state.inspectedIndices],
    uniqueInspectedIndices: [...state.uniqueInspectedIndices],
    eliminatedIndices: [...state.eliminatedIndices],
    result: state.result ? { ...state.result } : null,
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
  const fs = next.fibonacciSearchState
  if (!fs) return
  setVariable(next, "n", fs.arrayLength, "number")
  setVariable(next, "target", fs.target, "number")
  setVariable(next, "mode", fs.mode, "string")
  setVariable(next, "fibM2", fs.fibM2, "number")
  setVariable(next, "fibM1", fs.fibM1, "number")
  setVariable(next, "fibM", fs.fibM, "number")
  setVariable(next, "offset", fs.offset, "number")
  setVariable(
    next,
    "probe",
    fs.currentProbe ? fs.currentProbe.clampedIndex : null,
    fs.currentProbe ? "number" : "null",
  )
  setVariable(
    next,
    "a[probe]",
    fs.currentProbe?.value ?? null,
    fs.currentProbe?.value !== null && fs.currentProbe?.value !== undefined
      ? "number"
      : "null",
  )
  setVariable(
    next,
    "bestMatch",
    fs.bestMatchIndex,
    fs.bestMatchIndex !== null ? "number" : "null",
  )
  setVariable(
    next,
    "finalIndex",
    fs.finalCandidateIndex,
    fs.finalCandidateIndex !== null ? "number" : "null",
  )
}

function syncArrayAndRanges(next: UniversalVisualizationState) {
  const fs = next.fibonacciSearchState
  if (!fs) return

  if (fs.activeRange) {
    const [low, high] = fs.activeRange
    if (low <= high && fs.arrayLength > 0) {
      next.activeRangeBounds = [low, high]
      next.ranges = {
        active: {
          id: "active",
          label: `Candidate [${low}, ${high}]`,
          start: low,
          end: high,
          tone: "active",
        },
      }
    } else {
      next.activeRangeBounds = null
      next.ranges = {}
    }
  } else {
    next.activeRangeBounds = null
    next.ranges = {}
  }

  const pointers: UniversalVisualizationState["pointers"] = {}
  if (fs.offset >= 0 && fs.offset < fs.arrayLength) {
    pointers.offset = { name: "off", index: fs.offset, role: "secondary" }
  }
  if (fs.currentProbe && fs.currentProbe.clampedIndex < fs.arrayLength) {
    pointers.probe = {
      name: "i",
      index: fs.currentProbe.clampedIndex,
      role: "pivot",
    }
  }
  if (
    fs.finalCandidateIndex !== null &&
    fs.finalCandidateIndex < fs.arrayLength
  ) {
    pointers.final = {
      name: "final",
      index: fs.finalCandidateIndex,
      role: "primary",
    }
  }
  next.pointers = pointers
  next.activeMidpoint = fs.currentProbe?.clampedIndex ?? fs.finalCandidateIndex
  next.completedIndices = fs.result && fs.result.found ? [fs.result.index] : []
}

export function reduceFibonacciSearchEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const fs = next.fibonacciSearchState
  if (!fs) return false

  switch (event.type) {
    case "search.started": {
      const mode: FibonacciSearchMode =
        event.payload.mode === "first-occurrence"
          ? "first-occurrence"
          : "any-match"
      next.fibonacciSearchState = createInitialFibonacciSearchState({
        target: event.payload.target,
        mode,
        arrayLength: event.payload.elementCount,
      })
      next.phase = "running"
      syncVariables(next)
      syncArrayAndRanges(next)
      return true
    }

    case "fibonacci.generation_started": {
      fs.phase = "generating-fibonacci"
      fs.sequence = [...event.payload.initialSequence]
      fs.fibM2 = event.payload.fibM2
      fs.fibM1 = event.payload.fibM1
      fs.fibM = event.payload.fibM
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "fibonacci",
        index: null,
        value: fs.fibM,
        summary: event.explanation.summary,
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      return true
    }

    case "fibonacci.number_generated": {
      fs.phase = "generating-fibonacci"
      fs.fibM2 = event.payload.prev2
      fs.fibM1 = event.payload.prev1
      fs.fibM = event.payload.nextValue
      fs.sequence.push(event.payload.nextValue)
      fs.generationSteps.push({
        step: event.payload.step,
        prev2: event.payload.prev2,
        prev1: event.payload.prev1,
        nextValue: event.payload.nextValue,
        sequenceIndex: event.payload.sequenceIndex,
      })
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "fibonacci",
        index: null,
        value: event.payload.nextValue,
        summary: `${event.payload.prev2} + ${event.payload.prev1} = ${event.payload.nextValue}`,
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      return true
    }

    case "fibonacci.initial_window_selected": {
      fs.phase = "initializing-window"
      fs.fibM2 = event.payload.fibM2
      fs.fibM1 = event.payload.fibM1
      fs.fibM = event.payload.fibM
      fs.initialFibM = event.payload.fibM
      fs.sequence = [...event.payload.sequence]
      fs.partitionHistory.push({
        id: `fs-part-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stepLabel: "Initial",
        fibM2: event.payload.fibM2,
        fibM1: event.payload.fibM1,
        fibM: event.payload.fibM,
        offset: fs.offset,
        direction: "initial",
        probeIndex: null,
        probeValue: null,
      })
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "window",
        index: null,
        value: event.payload.fibM,
        summary: `Window (${event.payload.fibM2}, ${event.payload.fibM1}, ${event.payload.fibM})`,
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      syncArrayAndRanges(next)
      return true
    }

    case "fibonacci.offset_initialized": {
      fs.phase = "initializing-window"
      fs.offset = event.payload.offset
      syncVariables(next)
      syncArrayAndRanges(next)
      return true
    }

    case "fibonacci.probe_calculated": {
      fs.phase = "calculating-probe"
      fs.currentProbe = {
        offset: event.payload.offset,
        fibM2: event.payload.fibM2,
        fibM1: event.payload.fibM1,
        fibM: event.payload.fibM,
        rawIndex: event.payload.rawIndex,
        maxIndex: event.payload.maxIndex,
        clampedIndex: event.payload.clampedIndex,
        wasClamped: event.payload.wasClamped,
        value: null,
      }
      fs.comparisonText = null
      next.activeIndices = [event.payload.clampedIndex]
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "probe",
        index: event.payload.clampedIndex,
        value: null,
        summary: `Probe index = ${event.payload.clampedIndex}`,
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      syncArrayAndRanges(next)
      return true
    }

    case "fibonacci.probe_clamped": {
      if (fs.currentProbe) {
        fs.currentProbe.wasClamped = true
        fs.currentProbe.rawIndex = event.payload.rawIndex
        fs.currentProbe.clampedIndex = event.payload.clampedIndex
      }
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "probe",
        index: event.payload.clampedIndex,
        value: null,
        summary: `Clamped ${event.payload.rawIndex} -> ${event.payload.clampedIndex}`,
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      return true
    }

    case "fibonacci.partition_selected": {
      fs.phase = "comparing"
      fs.lastDirection = event.payload.direction
      if (event.payload.direction === "right") {
        fs.comparisonText = `${event.payload.probeValue} < ${event.payload.target}`
      } else if (event.payload.direction === "match") {
        fs.comparisonText = `${event.payload.probeValue} === ${event.payload.target}`
      } else if (event.payload.direction === "left-first-occurrence") {
        fs.comparisonText = `${event.payload.probeValue} === ${event.payload.target} (scan left)`
      } else {
        fs.comparisonText = `${event.payload.probeValue} > ${event.payload.target}`
      }
      syncVariables(next)
      return true
    }

    case "fibonacci.window_updated": {
      fs.phase = "reducing-window"
      fs.fibM2 = event.payload.fibM2
      fs.fibM1 = event.payload.fibM1
      fs.fibM = event.payload.fibM
      const probeIdx = fs.currentProbe?.clampedIndex ?? null
      const probeVal = fs.currentProbe?.value ?? null
      const direction =
        fs.lastDirection === "left-first-occurrence"
          ? "left-first-occurrence"
          : event.payload.direction
      fs.partitionHistory.push({
        id: `fs-part-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stepLabel: String(fs.partitionHistory.length),
        fibM2: event.payload.fibM2,
        fibM1: event.payload.fibM1,
        fibM: event.payload.fibM,
        offset:
          event.payload.direction === "right"
            ? (probeIdx ?? fs.offset)
            : fs.offset,
        direction,
        probeIndex: probeIdx,
        probeValue: probeVal,
      })
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "partition",
        index: probeIdx,
        value: probeVal,
        summary: `Window (${event.payload.fibM2}, ${event.payload.fibM1}, ${event.payload.fibM})`,
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      syncArrayAndRanges(next)
      return true
    }

    case "fibonacci.offset_updated": {
      fs.phase = "reducing-window"
      fs.offset = event.payload.nextOffset
      const lastPart = fs.partitionHistory[fs.partitionHistory.length - 1]
      if (lastPart && lastPart.direction === "right") {
        lastPart.offset = event.payload.nextOffset
      }
      const nextLow = Math.min(fs.arrayLength, fs.offset + 1)
      const currentHigh = fs.activeRange?.[1] ?? fs.arrayLength - 1
      fs.activeRange = nextLow <= currentHigh ? [nextLow, currentHigh] : null
      syncVariables(next)
      syncArrayAndRanges(next)
      return true
    }

    case "fibonacci.final_candidate_selected": {
      fs.phase = "checking-final-candidate"
      fs.finalCandidateIndex = event.payload.finalIndex
      fs.finalCandidateValue = event.payload.value
      fs.currentProbe = {
        offset: event.payload.offset,
        fibM2: fs.fibM2,
        fibM1: event.payload.fibM1,
        fibM: fs.fibM,
        rawIndex: event.payload.finalIndex,
        maxIndex: Math.max(0, fs.arrayLength - 1),
        clampedIndex: event.payload.finalIndex,
        wasClamped: false,
        value: event.payload.value,
      }
      next.activeIndices = [event.payload.finalIndex]
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "final",
        index: event.payload.finalIndex,
        value: event.payload.value,
        summary: `Final candidate index ${event.payload.finalIndex}`,
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      syncArrayAndRanges(next)
      return true
    }

    case "fibonacci.final_candidate_skipped": {
      fs.phase = "checking-final-candidate"
      fs.finalCandidateSkippedReason = event.payload.reason
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "final",
        index: null,
        value: null,
        summary: "Final candidate skipped",
        detail: event.payload.reason,
      })
      syncVariables(next)
      return true
    }

    default:
      return false
  }
}

export function syncFibonacciSearchSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const fs = next.fibonacciSearchState
  if (!fs) return

  switch (event.type) {
    case "element.read": {
      const idx = event.payload.index
      next.readingIndex = idx
      next.activeIndices = [idx]
      fs.inspectedIndices.push(idx)
      if (!fs.uniqueInspectedIndices.includes(idx)) {
        fs.uniqueInspectedIndices.push(idx)
      }
      if (fs.currentProbe && fs.currentProbe.clampedIndex === idx) {
        fs.currentProbe.value = event.payload.value
      }
      if (fs.finalCandidateIndex === idx) {
        fs.finalCandidateValue = event.payload.value
      }
      syncVariables(next)
      syncArrayAndRanges(next)
      break
    }

    case "element.compare": {
      fs.phase = "comparing"
      next.comparingIndices = [
        event.payload.leftIndex,
        event.payload.rightIndex,
      ]
      syncVariables(next)
      break
    }

    case "search.range_eliminated": {
      const elimSet = new Set(fs.eliminatedIndices)
      for (const idx of event.payload.eliminatedIndices) {
        elimSet.add(idx)
      }
      fs.eliminatedIndices = Array.from(elimSet).sort((a, b) => a - b)

      if (fs.arrayLength > 0) {
        const remaining: number[] = []
        for (let i = 0; i < fs.arrayLength; i++) {
          if (!elimSet.has(i)) remaining.push(i)
        }
        fs.activeRange =
          remaining.length > 0
            ? ([remaining[0]!, remaining[remaining.length - 1]!] as [
                number,
                number,
              ])
            : null
      }
      syncArrayAndRanges(next)
      break
    }

    case "search.match_found": {
      fs.bestMatchIndex = event.payload.index
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "result",
        index: event.payload.index,
        value: event.payload.value,
        summary: `Match at [${event.payload.index}]`,
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      syncArrayAndRanges(next)
      break
    }

    case "search.best_match_updated": {
      fs.bestMatchIndex = event.payload.candidateIndex
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "result",
        index: event.payload.candidateIndex,
        value: event.payload.value,
        summary: `Provisional match [${event.payload.candidateIndex}]`,
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      syncArrayAndRanges(next)
      break
    }

    case "search.result_returned": {
      fs.phase = "completed"
      const result = event.payload.result as FibonacciSearchResult
      fs.result = result
      fs.terminationReason = result.terminationReason
      if (result.found) {
        fs.bestMatchIndex = result.index
      }
      fs.history.push({
        id: `fs-hist-${event.stepIndex}`,
        stepIndex: event.stepIndex,
        stage: "result",
        index: result.found ? result.index : null,
        value: null,
        summary: result.found
          ? `Found at [${result.index}]`
          : "Target not found (-1)",
        detail: event.explanation.detail ?? "",
      })
      syncVariables(next)
      syncArrayAndRanges(next)
      break
    }

    case "execution.completed": {
      fs.phase = "completed"
      syncArrayAndRanges(next)
      break
    }

    default:
      break
  }
}
