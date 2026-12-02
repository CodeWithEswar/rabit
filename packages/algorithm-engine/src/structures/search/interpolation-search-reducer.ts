import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  InterpolationSearchMode,
  InterpolationSearchVisualizationState,
} from "./interpolation-search-state"

export function createInitialInterpolationSearchState(
  target: number,
  mode: InterpolationSearchMode = "any-match",
  arrayLength = 0,
): InterpolationSearchVisualizationState {
  const high = arrayLength - 1
  return {
    target,
    mode,
    arrayLength,
    phase: "ready",
    iteration: 0,
    low: arrayLength > 0 ? 0 : null,
    high: arrayLength > 0 ? high : null,
    lowValue: null,
    highValue: null,
    position: null,
    continuousPosition: null,
    probeValue: null,
    bestMatchIndex: null,
    probedIndices: [],
    eliminatedIndices: [],
    eliminatedIntervals: [],
    formula: null,
    activeComparison: null,
    terminationReason: null,
    result: null,
    history: [],
  }
}

export function cloneInterpolationSearchState(
  state: InterpolationSearchVisualizationState | null,
): InterpolationSearchVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    probedIndices: [...state.probedIndices],
    eliminatedIndices: [...state.eliminatedIndices],
    eliminatedIntervals: state.eliminatedIntervals.map((item) => ({ ...item })),
    formula: state.formula ? { ...state.formula } : null,
    activeComparison: state.activeComparison
      ? { ...state.activeComparison }
      : null,
    result: state.result ? { ...state.result } : null,
    history: state.history.map((entry) => ({ ...entry })),
  }
}

function ensureInterpolationState(
  next: UniversalVisualizationState,
): InterpolationSearchVisualizationState {
  if (next.interpolationSearchState) return next.interpolationSearchState
  const rawTarget = next.variables.target?.value
  const target = typeof rawTarget === "number" ? rawTarget : 0
  const created = createInitialInterpolationSearchState(
    target,
    "any-match",
    next.items.length,
  )
  next.interpolationSearchState = created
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

function syncInterpolationPointers(
  next: UniversalVisualizationState,
  interp: InterpolationSearchVisualizationState,
) {
  const pointers: UniversalVisualizationState["pointers"] = {}
  if (
    interp.low !== null &&
    interp.phase !== "completed" &&
    interp.low >= 0 &&
    interp.low < next.items.length
  ) {
    pointers.low = { name: "low", index: interp.low, role: "boundary" }
  }
  if (
    interp.high !== null &&
    interp.phase !== "completed" &&
    interp.high >= 0 &&
    interp.high < next.items.length
  ) {
    pointers.high = { name: "high", index: interp.high, role: "boundary" }
  }
  if (
    interp.position !== null &&
    interp.phase !== "completed" &&
    interp.position >= 0 &&
    interp.position < next.items.length
  ) {
    pointers.pos = { name: "pos", index: interp.position, role: "pivot" }
  }
  next.pointers = pointers
}

function addEliminatedRange(
  interp: InterpolationSearchVisualizationState,
  start: number,
  end: number,
) {
  if (start > end) return
  interp.eliminatedIntervals.push({ start, end })
  for (let i = start; i <= end; i++) {
    if (!interp.eliminatedIndices.includes(i)) {
      interp.eliminatedIndices.push(i)
    }
  }
}

export function reduceInterpolationSearchEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "search.started": {
      if (event.payload.implementation !== "interpolation") return false
      const mode: InterpolationSearchMode =
        event.payload.mode === "first-occurrence"
          ? "first-occurrence"
          : "any-match"
      const interp = createInitialInterpolationSearchState(
        event.payload.target,
        mode,
        event.payload.elementCount,
      )
      interp.phase =
        event.payload.elementCount > 0 ? "checking-range" : "completed"
      next.interpolationSearchState = interp
      next.searchState = null
      next.binarySearchState = null
      next.jumpSearchState = null
      next.activeIndices = []
      next.completedIndices = []
      next.comparingIndices = null
      next.pointers = {}
      next.lastComparisonOutcome = null
      next.ranges =
        event.payload.elementCount > 0
          ? {
              active: {
                id: "interp-active",
                start: 0,
                end: event.payload.elementCount - 1,
                label: `[0, ${event.payload.elementCount - 1}]`,
                tone: "active",
              },
            }
          : {}
      next.activeRangeBounds =
        event.payload.elementCount > 0
          ? [0, event.payload.elementCount - 1]
          : null
      setVar(next, "target", event.payload.target, "number", event.stepIndex)
      setVar(next, "mode", mode, "string", event.stepIndex)
      setVar(
        next,
        "low",
        event.payload.elementCount > 0 ? 0 : 0,
        "number",
        event.stepIndex,
      )
      setVar(
        next,
        "high",
        event.payload.elementCount - 1,
        "number",
        event.stepIndex,
      )
      syncInterpolationPointers(next, interp)
      return true
    }

    case "interpolation.boundaries_read": {
      const interp = ensureInterpolationState(next)
      interp.phase = "checking-range"
      interp.iteration = event.payload.iteration
      interp.low = event.payload.low
      interp.high = event.payload.high
      interp.lowValue = event.payload.lowValue
      interp.highValue = event.payload.highValue
      interp.position = null
      interp.continuousPosition = null
      interp.probeValue = null
      interp.activeComparison = null
      interp.formula = {
        iteration: event.payload.iteration,
        low: event.payload.low,
        high: event.payload.high,
        lowValue: event.payload.lowValue,
        highValue: event.payload.highValue,
        target: event.payload.target,
        valueDifference: null,
        indexSpan: event.payload.high - event.payload.low,
        numerator: null,
        denominator: null,
        fractionalOffset: null,
        continuousPosition: null,
        estimatedOffset: null,
        estimatedPosition: null,
        stage: "boundaries-read",
        equalBoundaryExplanation: null,
      }
      next.activeRangeBounds = [event.payload.low, event.payload.high]
      next.activeIndices =
        event.payload.low === event.payload.high
          ? [event.payload.low]
          : [event.payload.low, event.payload.high]
      next.ranges = {
        active: {
          id: `interp-range-${event.payload.iteration}`,
          start: event.payload.low,
          end: event.payload.high,
          label: `Active [${event.payload.low}, ${event.payload.high}]`,
          tone: "active",
        },
      }
      setVar(next, "low", event.payload.low, "number", event.stepIndex)
      setVar(next, "high", event.payload.high, "number", event.stepIndex)
      setVar(next, "a[low]", event.payload.lowValue, "number", event.stepIndex)
      setVar(
        next,
        "a[high]",
        event.payload.highValue,
        "number",
        event.stepIndex,
      )
      syncInterpolationPointers(next, interp)
      return true
    }

    case "interpolation.lower_bound_checked": {
      const interp = ensureInterpolationState(next)
      interp.phase = "checking-range"
      interp.activeComparison = {
        index: event.payload.low,
        value: event.payload.lowValue,
        target: event.payload.target,
        operator: "<",
        passed: event.payload.outOfRange,
        stage: "lower-bound",
      }
      if (event.payload.outOfRange) {
        interp.terminationReason = "target-below-min"
        addEliminatedRange(
          interp,
          event.payload.low,
          interp.high ?? event.payload.low,
        )
        interp.history.push({
          id: event.id,
          stepIndex: event.stepIndex,
          iteration: event.payload.iteration,
          low: event.payload.low,
          high: interp.high ?? event.payload.low,
          lowValue: event.payload.lowValue,
          highValue: interp.highValue,
          rangeCheckText: `target ${event.payload.target} < a[${event.payload.low}] (${event.payload.lowValue})`,
          equalBoundaries: null,
          numerator: null,
          denominator: null,
          estimatedPosition: null,
          continuousPosition: null,
          probeValue: null,
          comparisonText: `${event.payload.target} < ${event.payload.lowValue} -> true (exit)`,
          outcomeText:
            interp.bestMatchIndex !== null
              ? `Keep previously recorded match index ${interp.bestMatchIndex}`
              : `Target below active minimum; stop search`,
        })
      }
      return true
    }

    case "interpolation.upper_bound_checked": {
      const interp = ensureInterpolationState(next)
      interp.phase = "checking-range"
      interp.activeComparison = {
        index: event.payload.high,
        value: event.payload.highValue,
        target: event.payload.target,
        operator: ">",
        passed: event.payload.outOfRange,
        stage: "upper-bound",
      }
      if (interp.formula && !event.payload.outOfRange) {
        interp.formula.stage = "range-passed"
      }
      if (event.payload.outOfRange) {
        interp.terminationReason = "target-above-max"
        addEliminatedRange(
          interp,
          interp.low ?? event.payload.high,
          event.payload.high,
        )
        interp.history.push({
          id: event.id,
          stepIndex: event.stepIndex,
          iteration: event.payload.iteration,
          low: interp.low ?? event.payload.high,
          high: event.payload.high,
          lowValue: interp.lowValue,
          highValue: event.payload.highValue,
          rangeCheckText: `target ${event.payload.target} > a[${event.payload.high}] (${event.payload.highValue})`,
          equalBoundaries: null,
          numerator: null,
          denominator: null,
          estimatedPosition: null,
          continuousPosition: null,
          probeValue: null,
          comparisonText: `${event.payload.target} > ${event.payload.highValue} -> true (exit)`,
          outcomeText:
            interp.bestMatchIndex !== null
              ? `Keep previously recorded match index ${interp.bestMatchIndex}`
              : `Target above active maximum; stop search`,
        })
      }
      return true
    }

    case "interpolation.equal_boundaries_checked": {
      const interp = ensureInterpolationState(next)
      interp.phase = "checking-boundaries"
      interp.activeComparison = {
        index: event.payload.low,
        value: event.payload.lowValue,
        target: event.payload.highValue,
        operator: "===",
        passed: event.payload.equal,
        stage: "equal-boundaries",
      }
      if (interp.formula) {
        interp.formula.stage = event.payload.equal
          ? "equal-boundaries"
          : "range-passed"
        if (event.payload.equal) {
          interp.formula.denominator = 0
          interp.formula.equalBoundaryExplanation = event.payload.explanation
        }
      }
      setVar(
        next,
        "denominator",
        event.payload.highValue - event.payload.lowValue,
        "number",
        event.stepIndex,
      )
      return true
    }

    case "interpolation.constant_range_resolved": {
      const interp = ensureInterpolationState(next)
      interp.phase = "completed"
      interp.terminationReason = "equal-boundaries"
      interp.bestMatchIndex = event.payload.low
      interp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        iteration: event.payload.iteration,
        low: event.payload.low,
        high: event.payload.high,
        lowValue: event.payload.value,
        highValue: event.payload.value,
        rangeCheckText: `Passed [${event.payload.value}, ${event.payload.value}]`,
        equalBoundaries: true,
        numerator: null,
        denominator: 0,
        estimatedPosition: null,
        continuousPosition: null,
        probeValue: null,
        comparisonText: `a[${event.payload.low}] === a[${event.payload.high}] (${event.payload.value})`,
        outcomeText: `Constant range contains ${event.payload.target}: return index ${event.payload.low} without division`,
      })
      next.completedIndices = [event.payload.low]
      return true
    }

    case "interpolation.numerator_calculated": {
      const interp = ensureInterpolationState(next)
      interp.phase = "estimating-position"
      if (interp.formula) {
        interp.formula.valueDifference = event.payload.valueDifference
        interp.formula.indexSpan = event.payload.indexSpan
        interp.formula.numerator = event.payload.numerator
        interp.formula.stage = "numerator-computed"
      }
      setVar(
        next,
        "numerator",
        event.payload.numerator,
        "number",
        event.stepIndex,
      )
      return true
    }

    case "interpolation.denominator_calculated": {
      const interp = ensureInterpolationState(next)
      interp.phase = "estimating-position"
      if (interp.formula) {
        interp.formula.denominator = event.payload.denominator
        interp.formula.stage = "denominator-computed"
      }
      setVar(
        next,
        "denominator",
        event.payload.denominator,
        "number",
        event.stepIndex,
      )
      return true
    }

    case "interpolation.position_calculated": {
      const interp = ensureInterpolationState(next)
      interp.phase = "estimating-position"
      interp.position = event.payload.position
      interp.continuousPosition = event.payload.continuousPosition
      if (interp.formula) {
        interp.formula.numerator = event.payload.numerator
        interp.formula.denominator = event.payload.denominator
        interp.formula.fractionalOffset = event.payload.fractionalOffset
        interp.formula.continuousPosition = event.payload.continuousPosition
        interp.formula.estimatedOffset = event.payload.estimatedOffset
        interp.formula.estimatedPosition = event.payload.position
        interp.formula.stage = "position-estimated"
      }
      next.activeMidpoint = event.payload.position
      next.activeIndices = [event.payload.position]
      setVar(
        next,
        "position",
        event.payload.position,
        "number",
        event.stepIndex,
      )
      syncInterpolationPointers(next, interp)
      return true
    }

    case "search.best_match_updated": {
      if (!next.interpolationSearchState) return false
      const interp = next.interpolationSearchState
      interp.phase = "continuing-first-occurrence"
      interp.bestMatchIndex = event.payload.candidateIndex
      setVar(
        next,
        "result",
        event.payload.candidateIndex,
        "number",
        event.stepIndex,
      )
      return true
    }

    case "search.boundaries_updated": {
      if (!next.interpolationSearchState) return false
      const interp = next.interpolationSearchState
      interp.phase = "updating-boundaries"
      addEliminatedRange(
        interp,
        event.payload.previousLow,
        event.payload.low - 1,
      )
      addEliminatedRange(
        interp,
        event.payload.high + 1,
        event.payload.previousHigh,
      )
      interp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        iteration: interp.iteration,
        low: event.payload.previousLow,
        high: event.payload.previousHigh,
        lowValue: interp.lowValue,
        highValue: interp.highValue,
        rangeCheckText: "Passed",
        equalBoundaries: false,
        numerator: interp.formula?.numerator ?? null,
        denominator: interp.formula?.denominator ?? null,
        estimatedPosition: interp.position,
        continuousPosition: interp.continuousPosition,
        probeValue: interp.probeValue,
        comparisonText: event.payload.comparisonText,
        outcomeText: event.payload.outcomeText,
      })
      interp.low = event.payload.low
      interp.high = event.payload.high
      interp.position = null
      interp.continuousPosition = null
      interp.probeValue = null
      next.activeRangeBounds =
        event.payload.low <= event.payload.high
          ? [event.payload.low, event.payload.high]
          : null
      if (event.payload.low <= event.payload.high) {
        next.ranges = {
          active: {
            id: `interp-range-next-${interp.iteration}`,
            start: event.payload.low,
            end: event.payload.high,
            label: `Active [${event.payload.low}, ${event.payload.high}]`,
            tone: "active",
          },
        }
      } else {
        next.ranges = {}
      }
      setVar(next, "low", event.payload.low, "number", event.stepIndex)
      setVar(next, "high", event.payload.high, "number", event.stepIndex)
      syncInterpolationPointers(next, interp)
      return true
    }

    case "search.match_found": {
      if (!next.interpolationSearchState) return false
      const interp = next.interpolationSearchState
      interp.phase = "completed"
      interp.bestMatchIndex = event.payload.index
      interp.position = event.payload.index
      interp.probeValue = event.payload.value
      interp.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        iteration: interp.iteration || 1,
        low: interp.low ?? event.payload.index,
        high: interp.high ?? event.payload.index,
        lowValue: interp.lowValue,
        highValue: interp.highValue,
        rangeCheckText: "Passed",
        equalBoundaries: false,
        numerator: interp.formula?.numerator ?? null,
        denominator: interp.formula?.denominator ?? null,
        estimatedPosition: event.payload.index,
        continuousPosition: interp.continuousPosition,
        probeValue: event.payload.value,
        comparisonText: `${event.payload.value} === ${event.payload.target} -> true`,
        outcomeText: `Result confirmed at index ${event.payload.index}`,
      })
      next.completedIndices = [event.payload.index]
      next.activeIndices = [event.payload.index]
      return true
    }

    case "search.result_returned": {
      if (!next.interpolationSearchState) return false
      const interp = next.interpolationSearchState
      if ("terminationReason" in event.payload.result) {
        const res = event.payload
          .result as import("./interpolation-search-state").InterpolationSearchResult
        interp.result = res
        interp.terminationReason = res.terminationReason
      }
      interp.phase = "completed"
      if (interp.result?.found) {
        next.completedIndices = [interp.result.index]
      }
      next.pointers = {}
      return true
    }

    default:
      return false
  }
}

export function syncInterpolationSearchSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const interp = next.interpolationSearchState
  if (!interp) return

  if (event.type === "element.read") {
    const idx = event.payload.index
    interp.phase = "probing"
    interp.position = idx
    interp.probeValue = event.payload.value
    if (!interp.probedIndices.includes(idx)) {
      interp.probedIndices.push(idx)
    }
    if (interp.formula) {
      interp.formula.stage = "probed"
    }
    next.readingIndex = idx
    next.activeIndices = [idx]
    setVar(next, "a[pos]", event.payload.value, "number", event.stepIndex)
    syncInterpolationPointers(next, interp)
  } else if (event.type === "element.compare") {
    const idx = event.payload.leftIndex
    const val = event.payload.leftValue
    const target = event.payload.rightValue ?? interp.target
    const isEq = event.locationKey === "probe-compare" || val === target
    interp.activeComparison = {
      index: idx,
      value: val,
      target,
      operator: isEq ? "===" : val < target ? "<" : ">",
      passed: isEq ? val === target : val < target,
      stage: isEq ? "probe-equality" : "probe-ordering",
    }
  } else if (event.type === "execution.completed") {
    interp.phase = "completed"
    interp.activeComparison = null
    next.comparingIndices = null
    next.pointers = {}
    if (interp.result?.found) {
      next.completedIndices = [interp.result.index]
    }
  }
}
