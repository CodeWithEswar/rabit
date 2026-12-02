import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  BinaryBoundaryConvention,
  BinarySearchImplementation,
  BinarySearchMode,
  BinarySearchVisualizationState,
} from "./binary-search-state"

export function getConventionForMode(
  mode: BinarySearchMode,
): BinaryBoundaryConvention {
  return mode === "lower-bound" || mode === "upper-bound"
    ? "half-open"
    : "inclusive"
}

export function createInitialBinarySearchState(
  elementCount: number,
  target: number,
  mode: BinarySearchMode = "standard",
  implementation: BinarySearchImplementation = "iterative",
  variant?: string,
): BinarySearchVisualizationState {
  const convention = getConventionForMode(mode)
  const high = convention === "inclusive" ? elementCount - 1 : elementCount
  return {
    mode,
    implementation,
    convention,
    target,
    low: 0,
    high,
    mid: null,
    midValue: null,
    initialCount: elementCount,
    remainingCount: elementCount,
    eliminatedCount: 0,
    activeRange: [0, high],
    eliminatedIndices: [],
    probedIndices: [],
    matchingIndices: [],
    candidateIndex: null,
    insertionIndex: null,
    boundaryPhase: mode === "all" ? "first" : "single",
    firstPhaseResult: null,
    firstPhaseProbes: 0,
    lastPhaseResult: null,
    lastPhaseProbes: 0,
    comparisonResult: null,
    status: "ready",
    result: null,
    history: [],
    variant: variant ?? mode,
  }
}

export function cloneBinarySearchState(
  state: BinarySearchVisualizationState | null,
): BinarySearchVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    activeRange: [...state.activeRange] as [number, number],
    eliminatedIndices: [...state.eliminatedIndices],
    probedIndices: [...state.probedIndices],
    matchingIndices: [...state.matchingIndices],
    result: state.result
      ? state.result.mode === "all"
        ? { ...state.result, indices: [...state.result.indices] }
        : { ...state.result }
      : null,
    history: state.history.map((entry) => ({
      ...entry,
      range: [...entry.range] as [number, number],
    })),
  }
}

function updateSearchBoundaryPointers(
  next: UniversalVisualizationState,
  bs: BinarySearchVisualizationState,
  stepIndex: number,
) {
  const n = next.items.length
  const nextPointers: UniversalVisualizationState["pointers"] = {}
  if (n > 0) {
    if (bs.low >= 0 && bs.low < n) {
      nextPointers.low = {
        name: "low",
        index: bs.low,
        role: "boundary",
      }
    }
    if (bs.mid !== null && bs.mid >= 0 && bs.mid < n) {
      nextPointers.mid = {
        name: "mid",
        index: bs.mid,
        role: "primary",
      }
    }
    if (bs.convention === "inclusive") {
      if (bs.high >= 0 && bs.high < n) {
        nextPointers.high = {
          name: "high",
          index: bs.high,
          role: "pivot",
        }
      }
    } else {
      // Half-open [low, high): high === n is exclusive end sentinel outside element cells.
      if (bs.high >= 0 && bs.high < n) {
        nextPointers.high = {
          name: "high",
          index: bs.high,
          role: "pivot",
        }
      }
    }
  }
  next.pointers = nextPointers
  next.variables.low = {
    name: "low",
    value: bs.low,
    valueType: "number",
    scope: "search",
    changedAtStep: stepIndex,
  }
  next.variables.high = {
    name: "high",
    value: bs.high,
    valueType: "number",
    scope: "search",
    changedAtStep: stepIndex,
  }
  if (bs.mid !== null) {
    next.variables.mid = {
      name: "mid",
      value: bs.mid,
      valueType: "number",
      scope: "search",
      changedAtStep: stepIndex,
    }
  }
}

function computeRemainingCount(
  low: number,
  high: number,
  convention: BinaryBoundaryConvention,
): number {
  return convention === "inclusive"
    ? Math.max(0, high - low + 1)
    : Math.max(0, high - low)
}

function computeActiveIndices(
  n: number,
  low: number,
  high: number,
  convention: BinaryBoundaryConvention,
): number[] {
  const end = convention === "inclusive" ? Math.min(n - 1, high) : Math.min(n - 1, high - 1)
  const out: number[] = []
  for (let i = Math.max(0, low); i <= end; i++) {
    out.push(i)
  }
  return out
}

export function reduceBinarySearchEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const n = next.items.length
  const bs = next.binarySearchState

  switch (event.type) {
    case "search.started": {
      if (!bs) return false
      if (event.payload.mode === "jump") return false
      const executedMode = event.payload.mode as BinarySearchMode
      const executedImpl =
        (event.payload.implementation as BinarySearchImplementation | undefined) ??
        bs.implementation
      const convention = getConventionForMode(executedMode)
      bs.mode = executedMode
      bs.implementation = executedImpl
      bs.convention = convention
      bs.boundaryPhase = executedMode === "all" ? "first" : "single"
      bs.target = event.payload.target
      bs.status = "initializing"
      next.variables.mode = {
        name: "mode",
        value: executedMode,
        valueType: "string",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      next.variables.implementation = {
        name: "implementation",
        value: executedImpl,
        valueType: "string",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return true
    }

    case "search.range_initialized": {
      if (!bs) return false
      const { low, high, convention, phaseLabel } = event.payload
      bs.low = low
      bs.high = high
      bs.mid = null
      bs.midValue = null
      bs.convention = convention
      bs.activeRange = [low, high]
      bs.remainingCount = computeRemainingCount(low, high, convention)
      bs.status = "initializing"
      if (phaseLabel === "last") {
        bs.eliminatedIndices = []
        bs.eliminatedCount = 0
      }
      next.activeIndices = computeActiveIndices(n, low, high, convention)
      next.activeRangeBounds = [low, convention === "inclusive" ? high + 1 : high]
      next.activeMidpoint = null
      updateSearchBoundaryPointers(next, bs, event.stepIndex)
      return true
    }

    case "search.boundary_phase_started": {
      if (!bs) return false
      bs.boundaryPhase = event.payload.phase
      bs.candidateIndex = null
      bs.comparisonResult = null
      return true
    }

    case "search.midpoint_calculated": {
      if (!bs) return false
      const { low, high, mid, value, convention } = event.payload
      bs.low = low
      bs.high = high
      bs.mid = mid
      bs.midValue = value
      bs.convention = convention
      bs.activeRange = [low, high]
      bs.remainingCount = computeRemainingCount(low, high, convention)
      if (!bs.probedIndices.includes(mid)) {
        bs.probedIndices.push(mid)
      }
      if (bs.boundaryPhase === "first") {
        bs.firstPhaseProbes += 1
      } else if (bs.boundaryPhase === "last") {
        bs.lastPhaseProbes += 1
      }
      bs.status = "comparing"
      next.readingIndex = mid
      next.activeMidpoint = mid
      next.activeIndices = computeActiveIndices(n, low, high, convention)
      updateSearchBoundaryPointers(next, bs, event.stepIndex)
      next.variables["a[mid]"] = {
        name: "a[mid]",
        value,
        valueType: "number",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return true
    }

    case "search.direction_selected": {
      if (!bs) return false
      const { mid, midValue, target, direction, reason } = event.payload
      bs.comparisonResult = direction
      const remainingBefore = computeRemainingCount(bs.low, bs.high, bs.convention)
      const phase: "single" | "first" | "last" =
        bs.boundaryPhase === "first" || bs.boundaryPhase === "last"
          ? bs.boundaryPhase
          : "single"
      bs.history.push({
        iteration: bs.history.length + 1,
        stepIndex: event.stepIndex,
        phase,
        convention: bs.convention,
        range: [bs.low, bs.high],
        low: bs.low,
        high: bs.high,
        mid,
        value: midValue,
        target,
        decision: direction,
        remainingBefore,
        eliminatedCount: bs.eliminatedCount,
        note: reason,
      })
      next.lastComparisonOutcome = {
        mode: "search",
        leftIndex: mid,
        rightIndex: mid,
        leftValue: midValue,
        rightValue: target,
        swapRequired: false,
        searchTarget: target,
        searchMatched: direction === "match",
      }
      return true
    }

    case "search.candidate_updated": {
      if (!bs) return false
      bs.candidateIndex = event.payload.candidateIndex
      bs.status = "matched"
      if (!bs.matchingIndices.includes(event.payload.candidateIndex)) {
        bs.matchingIndices.push(event.payload.candidateIndex)
        bs.matchingIndices.sort((a, b) => a - b)
      }
      next.variables.candidate = {
        name: "candidate",
        value: event.payload.candidateIndex,
        valueType: "number",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return true
    }

    case "search.range_eliminated": {
      if (!bs) return false
      const seen = new Set(bs.eliminatedIndices)
      for (const idx of event.payload.eliminatedIndices) {
        if (idx >= 0 && idx < n) {
          seen.add(idx)
        }
      }
      bs.eliminatedIndices = Array.from(seen).sort((a, b) => a - b)
      bs.eliminatedCount = bs.eliminatedIndices.length
      bs.status = "eliminating"
      if (bs.history.length > 0) {
        const last = bs.history[bs.history.length - 1]!
        last.eliminatedCount = bs.eliminatedIndices.length
      }
      return true
    }

    case "search.boundary_updated": {
      if (!bs) return false
      const { low, high, convention } = event.payload
      bs.low = low
      bs.high = high
      bs.mid = null
      bs.midValue = null
      bs.convention = convention
      bs.activeRange = [low, high]
      bs.remainingCount = computeRemainingCount(low, high, convention)
      next.activeIndices = computeActiveIndices(n, low, high, convention)
      next.activeRangeBounds = [low, convention === "inclusive" ? high + 1 : high]
      next.activeMidpoint = null
      updateSearchBoundaryPointers(next, bs, event.stepIndex)
      return true
    }

    case "search.boundary_phase_completed": {
      if (!bs) return false
      if (event.payload.phase === "first") {
        bs.firstPhaseResult = event.payload.boundaryIndex
      } else {
        bs.lastPhaseResult = event.payload.boundaryIndex
        bs.boundaryPhase = "materialize"
      }
      return true
    }

    case "search.insertion_position_found": {
      if (!bs) return false
      bs.insertionIndex = event.payload.insertionIndex
      bs.status = "insertion-found"
      next.insertionIndex = event.payload.insertionIndex
      next.variables.result = {
        name: "result",
        value: event.payload.insertionIndex,
        valueType: "number",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return true
    }

    case "search.output_index_recorded": {
      if (!bs) return false
      if (!bs.matchingIndices.includes(event.payload.index)) {
        bs.matchingIndices.push(event.payload.index)
        bs.matchingIndices.sort((a, b) => a - b)
      }
      if (!next.completedIndices.includes(event.payload.index)) {
        next.completedIndices = [...next.completedIndices, event.payload.index].sort(
          (a, b) => a - b,
        )
      }
      next.variables.matches = {
        name: "matches",
        value: [...bs.matchingIndices],
        valueType: "array",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return true
    }

    default:
      return false
  }
}

export function syncBinarySearchSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const bs = next.binarySearchState
  if (!bs) return

  if (event.type === "search.match_found") {
    bs.status = "matched"
    if (!bs.matchingIndices.includes(event.payload.index)) {
      bs.matchingIndices.push(event.payload.index)
      bs.matchingIndices.sort((a, b) => a - b)
    }
    bs.candidateIndex = event.payload.index
    next.lastComparisonOutcome = {
      mode: "search",
      leftIndex: event.payload.index,
      rightIndex: event.payload.index,
      leftValue: event.payload.value,
      rightValue: event.payload.target,
      swapRequired: false,
      searchTarget: event.payload.target,
      searchMatched: true,
    }
    return
  }

  if (event.type === "search.range_exhausted") {
    if (
      bs.mode === "standard" ||
      ((bs.mode === "first" || bs.mode === "last") && bs.candidateIndex === null)
    ) {
      bs.status = "not-found"
    }
    bs.mid = null
    bs.midValue = null
    next.activeIndices = []
    return
  }

  if (event.type === "search.result_returned") {
    const res = event.payload.result
    if ("insertionIndex" in res) {
      bs.result = res
      bs.insertionIndex = res.insertionIndex
      bs.status = "insertion-found"
      next.insertionIndex = res.insertionIndex
      next.completedIndices =
        res.insertionIndex >= 0 && res.insertionIndex < next.items.length
          ? [res.insertionIndex]
          : []
      next.variables.result = {
        name: "result",
        value: res.insertionIndex,
        valueType: "number",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return
    }
    if ("indices" in res) {
      bs.result = {
        mode: "all",
        found: res.found,
        indices: [...res.indices],
        firstIndex: res.indices.length > 0 ? res.indices[0]! : -1,
        lastIndex: res.indices.length > 0 ? res.indices[res.indices.length - 1]! : -1,
      }
      bs.matchingIndices = [...res.indices]
      bs.boundaryPhase = "done"
      bs.status = res.found ? "found" : "not-found"
      next.completedIndices = [...res.indices]
      next.variables.result = {
        name: "result",
        value: [...res.indices],
        valueType: "array",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return
    }
    if (bs.mode === "standard" || bs.mode === "first" || bs.mode === "last") {
      bs.result = {
        mode: bs.mode,
        found: res.found,
        index: res.index,
      }
      bs.status = res.found ? "found" : "not-found"
      bs.matchingIndices = res.found ? [res.index] : []
      next.completedIndices = res.found ? [res.index] : []
      next.variables.result = {
        name: "result",
        value: res.index,
        valueType: "number",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
    }
  }
}
