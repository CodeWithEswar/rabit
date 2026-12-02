import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  ExponentialSearchMode,
  ExponentialSearchVisualizationState,
} from "./exponential-search-state"

export function createInitialExponentialSearchState(
  target: number,
  mode: ExponentialSearchMode = "any-match",
  arrayLength = 0,
): ExponentialSearchVisualizationState {
  return {
    target,
    mode,
    arrayLength,
    phase: "ready",
    initialProbeDone: false,
    initialProbeMatch: null,
    currentBound: null,
    previousValidBound: null,
    stoppingBound: null,
    outOfBoundsStop: false,
    doublings: 0,
    expansionIndices: [],
    expansionHistory: [],
    candidateRange: null,
    candidateSize: 0,
    binaryChild: null,
    inspectedIndices: [],
    uniqueInspectedIndices: [],
    eliminatedIndices: [],
    bestMatchIndex: null,
    terminationReason: null,
    result: null,
    history: [],
  }
}

export function cloneExponentialSearchState(
  state: ExponentialSearchVisualizationState | null,
): ExponentialSearchVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    expansionIndices: [...state.expansionIndices],
    expansionHistory: state.expansionHistory.map((item) => ({ ...item })),
    candidateRange: state.candidateRange
      ? ([...state.candidateRange] as [number, number])
      : null,
    binaryChild: state.binaryChild
      ? {
          ...state.binaryChild,
          probedIndices: [...state.binaryChild.probedIndices],
          activeRange: state.binaryChild.activeRange
            ? ([...state.binaryChild.activeRange] as [number, number])
            : null,
        }
      : null,
    inspectedIndices: [...state.inspectedIndices],
    uniqueInspectedIndices: [...state.uniqueInspectedIndices],
    eliminatedIndices: [...state.eliminatedIndices],
    result: state.result ? { ...state.result } : null,
    history: state.history.map((item) => ({ ...item })),
  }
}

function ensureExponentialState(
  next: UniversalVisualizationState,
): ExponentialSearchVisualizationState {
  if (next.exponentialSearchState) return next.exponentialSearchState
  const rawTarget = next.variables.target?.value
  const target = typeof rawTarget === "number" ? rawTarget : 0
  const created = createInitialExponentialSearchState(
    target,
    "any-match",
    next.items.length,
  )
  next.exponentialSearchState = created
  return created
}

function setVar(
  next: UniversalVisualizationState,
  name: string,
  value: unknown,
  valueType: "number" | "string" | "boolean" | "array" | "object" | "null",
  stepIndex: number,
) {
  const prev = next.variables[name]
  next.variables[name] = {
    name,
    value,
    valueType,
    scope: "search",
    previousValue: prev?.value,
    changedAtStep: stepIndex,
  }
}

function recordInspected(
  exp: ExponentialSearchVisualizationState,
  index: number,
) {
  exp.inspectedIndices.push(index)
  if (!exp.uniqueInspectedIndices.includes(index)) {
    exp.uniqueInspectedIndices.push(index)
  }
}

function syncExponentialPointers(
  next: UniversalVisualizationState,
  exp: ExponentialSearchVisualizationState,
) {
  const pointers: UniversalVisualizationState["pointers"] = {}
  const n = next.items.length
  if (exp.phase === "binary-search" && exp.binaryChild) {
    if (exp.binaryChild.low >= 0 && exp.binaryChild.low < n) {
      pointers.low = {
        name: "low",
        index: exp.binaryChild.low,
        role: "boundary",
      }
    }
    if (exp.binaryChild.high >= 0 && exp.binaryChild.high < n) {
      pointers.high = {
        name: "high",
        index: exp.binaryChild.high,
        role: "boundary",
      }
    }
    if (
      exp.binaryChild.mid !== null &&
      exp.binaryChild.mid >= 0 &&
      exp.binaryChild.mid < n
    ) {
      pointers.mid = {
        name: "mid",
        index: exp.binaryChild.mid,
        role: "primary",
      }
    }
  } else if (exp.phase !== "completed") {
    if (
      exp.currentBound !== null &&
      exp.currentBound >= 0 &&
      exp.currentBound < n
    ) {
      pointers.bound = {
        name: "bound",
        index: exp.currentBound,
        role: "pivot",
      }
    } else if (exp.initialProbeDone && n > 0) {
      pointers.init = {
        name: "a[0]",
        index: 0,
        role: "boundary",
      }
    }
  }
  next.pointers = pointers
}

export function reduceExponentialSearchEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "search.started": {
      if (event.payload.implementation !== "exponential") return false
      const mode: ExponentialSearchMode =
        event.payload.mode === "first-occurrence"
          ? "first-occurrence"
          : "any-match"
      const exp = createInitialExponentialSearchState(
        event.payload.target,
        mode,
        event.payload.elementCount,
      )
      exp.phase =
        event.payload.elementCount > 0 ? "checking-first-element" : "completed"
      next.exponentialSearchState = exp
      next.searchState = null
      next.binarySearchState = null
      next.jumpSearchState = null
      next.interpolationSearchState = null
      next.activeIndices = []
      next.completedIndices = []
      next.comparingIndices = null
      next.pointers = {}
      next.ranges = {}
      next.lastComparisonOutcome = null
      setVar(next, "n", event.payload.elementCount, "number", event.stepIndex)
      setVar(next, "target", event.payload.target, "number", event.stepIndex)
      setVar(next, "mode", mode, "string", event.stepIndex)
      return true
    }

    case "exponential.initial_probe": {
      const exp = ensureExponentialState(next)
      exp.phase = "checking-first-element"
      exp.initialProbeDone = true
      exp.initialProbeMatch = event.payload.matched
      recordInspected(exp, event.payload.index)
      if (event.payload.matched) {
        exp.bestMatchIndex = 0
        exp.terminationReason = "initial-match"
        next.completedIndices = [0]
      } else if (event.payload.exceeded) {
        exp.terminationReason = "target-below-min"
        for (let i = 0; i < next.items.length; i++) {
          exp.eliminatedIndices.push(i)
        }
      }
      next.readingIndex = 0
      next.activeIndices = [0]
      exp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        stage: "initial",
        index: 0,
        value: event.payload.value,
        summary: event.explanation.summary,
        detail: `Initial probe a[0] = ${event.payload.value} vs target ${event.payload.target}`,
      })
      setVar(next, "a[0]", event.payload.value, "number", event.stepIndex)
      syncExponentialPointers(next, exp)
      return true
    }

    case "exponential.expansion_started": {
      const exp = ensureExponentialState(next)
      exp.phase = "expanding-range"
      exp.currentBound = event.payload.initialBound
      setVar(
        next,
        "bound",
        event.payload.initialBound,
        "number",
        event.stepIndex,
      )
      syncExponentialPointers(next, exp)
      return true
    }

    case "exponential.bound_selected": {
      const exp = ensureExponentialState(next)
      exp.phase = "expanding-range"
      exp.previousValidBound = event.payload.previousValidBound
      if (event.payload.inBounds) {
        exp.currentBound = event.payload.bound
        if (!exp.expansionIndices.includes(event.payload.bound)) {
          exp.expansionIndices.push(event.payload.bound)
        }
        recordInspected(exp, event.payload.bound)
        next.readingIndex = event.payload.bound
        next.activeIndices = [event.payload.bound]
      } else {
        exp.stoppingBound = event.payload.bound
        exp.outOfBoundsStop = true
        exp.currentBound = event.payload.previousValidBound
        exp.expansionHistory.push({
          step: exp.expansionHistory.length + 1,
          bound: event.payload.bound,
          previousBound: event.payload.previousValidBound,
          inBounds: false,
          value: null,
          comparisonText: `bound ${event.payload.bound} >= n (${event.payload.elementCount})`,
          passedToNext: false,
          nextBound: null,
        })
      }
      setVar(next, "bound", event.payload.bound, "number", event.stepIndex)
      syncExponentialPointers(next, exp)
      return true
    }

    case "exponential.bound_checked": {
      const exp = ensureExponentialState(next)
      exp.phase = "expanding-range"
      const val = event.payload.value
      exp.expansionHistory.push({
        step: exp.expansionHistory.length + 1,
        bound: event.payload.bound,
        previousBound: exp.previousValidBound,
        inBounds: true,
        value: val,
        comparisonText: event.payload.continueDoubling
          ? `${val} < ${event.payload.target}`
          : `${val} >= ${event.payload.target}`,
        passedToNext: event.payload.continueDoubling,
        nextBound: event.payload.continueDoubling
          ? event.payload.bound * 2
          : null,
      })
      exp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        stage: "expansion",
        index: event.payload.bound,
        value: val,
        summary: event.explanation.summary,
        detail: `Expansion check at [${event.payload.bound}] = ${val}`,
      })
      setVar(next, "a[bound]", val, "number", event.stepIndex)
      return true
    }

    case "exponential.bound_doubled": {
      const exp = ensureExponentialState(next)
      exp.doublings = event.payload.doublings
      setVar(next, "bound", event.payload.nextBound, "number", event.stepIndex)
      return true
    }

    case "exponential.expansion_stopped": {
      const exp = ensureExponentialState(next)
      exp.phase = "discovering-candidate-range"
      exp.stoppingBound = event.payload.stoppingBound
      exp.outOfBoundsStop = event.payload.outOfBounds
      exp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        stage: "expansion",
        index: event.payload.outOfBounds ? null : event.payload.stoppingBound,
        value: null,
        summary: event.payload.reason,
        detail: `Stopped at bound = ${event.payload.stoppingBound}`,
      })
      return true
    }

    case "exponential.candidate_range_calculated": {
      const exp = ensureExponentialState(next)
      exp.phase = "discovering-candidate-range"
      exp.candidateRange = [event.payload.low, event.payload.high]
      exp.candidateSize = event.payload.size
      const mergedElim = new Set([
        ...exp.eliminatedIndices,
        ...event.payload.eliminatedLeftIndices,
        ...event.payload.eliminatedRightIndices,
      ])
      exp.eliminatedIndices = [...mergedElim]
      if (event.payload.size === 0) {
        exp.terminationReason = "empty-candidate-interval"
        next.ranges = {}
        next.activeRangeBounds = null
      } else {
        next.activeRangeBounds = [event.payload.low, event.payload.high]
        next.ranges = {
          candidate: {
            id: "exp-candidate",
            start: event.payload.low,
            end: event.payload.high,
            label: `Candidate [${event.payload.low}, ${event.payload.high}]`,
            tone: "active",
          },
        }
      }
      exp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        stage: "candidate",
        index: event.payload.low,
        value: null,
        summary: event.explanation.summary,
        detail: `low = floor(${event.payload.stoppingBound} / 2) + 1 = ${event.payload.low}, high = ${event.payload.high}`,
      })
      setVar(next, "low", event.payload.low, "number", event.stepIndex)
      setVar(next, "high", event.payload.high, "number", event.stepIndex)
      syncExponentialPointers(next, exp)
      return true
    }

    case "exponential.binary_search_started": {
      const exp = ensureExponentialState(next)
      exp.phase = "binary-search"
      exp.binaryChild = {
        low: event.payload.low,
        high: event.payload.high,
        mid: null,
        midValue: null,
        probedIndices: [],
        bestMatchIndex: null,
        activeRange:
          event.payload.low <= event.payload.high
            ? [event.payload.low, event.payload.high]
            : null,
        comparisonText: null,
      }
      syncExponentialPointers(next, exp)
      return true
    }

    case "search.range_initialized": {
      if (!next.exponentialSearchState) return false
      const exp = next.exponentialSearchState
      exp.phase = "binary-search"
      exp.binaryChild = {
        low: event.payload.low,
        high: event.payload.high,
        mid: null,
        midValue: null,
        probedIndices: [],
        bestMatchIndex: exp.binaryChild?.bestMatchIndex ?? null,
        activeRange:
          event.payload.low <= event.payload.high
            ? [event.payload.low, event.payload.high]
            : null,
        comparisonText: null,
      }
      syncExponentialPointers(next, exp)
      return true
    }

    case "search.midpoint_calculated": {
      if (!next.exponentialSearchState) return false
      const exp = next.exponentialSearchState
      exp.phase = "binary-search"
      recordInspected(exp, event.payload.mid)
      const child = exp.binaryChild ?? {
        low: event.payload.low,
        high: event.payload.high,
        mid: event.payload.mid,
        midValue: event.payload.value,
        probedIndices: [],
        bestMatchIndex: exp.bestMatchIndex,
        activeRange: [event.payload.low, event.payload.high],
        comparisonText: null,
      }
      child.low = event.payload.low
      child.high = event.payload.high
      child.mid = event.payload.mid
      child.midValue = event.payload.value
      child.activeRange = [event.payload.low, event.payload.high]
      if (!child.probedIndices.includes(event.payload.mid)) {
        child.probedIndices.push(event.payload.mid)
      }
      exp.binaryChild = child
      next.activeMidpoint = event.payload.mid
      next.activeIndices = [event.payload.mid]
      next.readingIndex = event.payload.mid
      setVar(next, "mid", event.payload.mid, "number", event.stepIndex)
      setVar(next, "a[mid]", event.payload.value, "number", event.stepIndex)
      syncExponentialPointers(next, exp)
      return true
    }

    case "search.direction_selected": {
      if (!next.exponentialSearchState) return false
      const exp = next.exponentialSearchState
      if (exp.binaryChild) {
        exp.binaryChild.comparisonText = event.payload.reason
      }
      exp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        stage: "binary",
        index: event.payload.mid,
        value: event.payload.midValue,
        summary: event.payload.reason,
        detail: `Binary midpoint [${event.payload.mid}] = ${event.payload.midValue}`,
      })
      return true
    }

    case "search.candidate_updated": {
      if (!next.exponentialSearchState) return false
      const exp = next.exponentialSearchState
      exp.bestMatchIndex = event.payload.candidateIndex
      if (exp.binaryChild) {
        exp.binaryChild.bestMatchIndex = event.payload.candidateIndex
      }
      setVar(
        next,
        "result",
        event.payload.candidateIndex,
        "number",
        event.stepIndex,
      )
      return true
    }

    case "search.range_eliminated": {
      if (!next.exponentialSearchState) return false
      const exp = next.exponentialSearchState
      const merged = new Set([
        ...exp.eliminatedIndices,
        ...event.payload.eliminatedIndices,
      ])
      exp.eliminatedIndices = [...merged]
      return true
    }

    case "search.boundary_updated": {
      if (!next.exponentialSearchState) return false
      const exp = next.exponentialSearchState
      if (exp.binaryChild) {
        exp.binaryChild.low = event.payload.low
        exp.binaryChild.high = event.payload.high
        exp.binaryChild.activeRange =
          event.payload.low <= event.payload.high
            ? [event.payload.low, event.payload.high]
            : null
      }
      next.activeRangeBounds =
        event.payload.low <= event.payload.high
          ? [event.payload.low, event.payload.high]
          : null
      setVar(next, "low", event.payload.low, "number", event.stepIndex)
      setVar(next, "high", event.payload.high, "number", event.stepIndex)
      syncExponentialPointers(next, exp)
      return true
    }

    case "search.match_found": {
      if (!next.exponentialSearchState) return false
      const exp = next.exponentialSearchState
      exp.bestMatchIndex = event.payload.index
      if (exp.binaryChild) {
        exp.binaryChild.bestMatchIndex = event.payload.index
      }
      next.completedIndices = [event.payload.index]
      next.activeIndices = [event.payload.index]
      return true
    }

    case "exponential.binary_search_completed": {
      const exp = ensureExponentialState(next)
      if (event.payload.resultIndex >= 0) {
        exp.bestMatchIndex = event.payload.resultIndex
      }
      exp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        stage: "binary",
        index:
          event.payload.resultIndex >= 0 ? event.payload.resultIndex : null,
        value: null,
        summary: event.explanation.summary,
        detail: `Candidate interval [${event.payload.low}, ${event.payload.high}]`,
      })
      return true
    }

    case "search.result_returned": {
      if (!next.exponentialSearchState) return false
      const exp = next.exponentialSearchState
      if ("terminationReason" in event.payload.result) {
        const res = event.payload
          .result as import("./exponential-search-state").ExponentialSearchResult
        exp.result = res
        exp.terminationReason = res.terminationReason
      }
      exp.phase = "completed"
      if (exp.result?.found) {
        next.completedIndices = [exp.result.index]
      }
      exp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        stage: "result",
        index: exp.result?.found ? exp.result.index : null,
        value: null,
        summary: event.explanation.summary,
        detail: `Termination: ${exp.terminationReason ?? "completed"}`,
      })
      next.pointers = {}
      return true
    }

    default:
      return false
  }
}

export function syncExponentialSearchSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const exp = next.exponentialSearchState
  if (!exp) return
  if (event.type === "execution.completed") {
    exp.phase = "completed"
    next.comparingIndices = null
    next.pointers = {}
    if (exp.result?.found) {
      next.completedIndices = [exp.result.index]
    }
  }
}
