import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  LinearSearchMode,
  LinearSearchResult,
  SearchVisualizationState,
} from "./search-state"

export function createInitialSearchState(
  target: number,
  mode: LinearSearchMode = "first",
  variant?: string,
): SearchVisualizationState {
  return {
    mode,
    target,
    currentIndex: null,
    currentValue: null,
    visitedIndices: [],
    rejectedIndices: [],
    matchingIndices: [],
    latestMatchIndex: null,
    comparisonResult: null,
    status: "ready",
    result: null,
    earlyExited: false,
    history: [],
    variant: variant ?? mode,
  }
}

export function cloneSearchState(
  state: SearchVisualizationState | null,
): SearchVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    visitedIndices: [...state.visitedIndices],
    rejectedIndices: [...state.rejectedIndices],
    matchingIndices: [...state.matchingIndices],
    result: state.result
      ? state.result.mode === "all"
        ? { ...state.result, indices: [...state.result.indices] }
        : { ...state.result }
      : null,
    history: state.history.map((entry) => ({
      ...entry,
      matchingIndices: [...entry.matchingIndices],
    })),
  }
}

function ensureSearchState(
  next: UniversalVisualizationState,
): SearchVisualizationState {
  if (next.searchState) return next.searchState
  const rawTarget = next.variables.target?.value
  const target = typeof rawTarget === "number" ? rawTarget : 0
  const created = createInitialSearchState(target, "first")
  next.searchState = created
  return created
}

export function reduceSearchEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  if (
    next.binarySearchState ||
    next.jumpSearchState ||
    next.interpolationSearchState ||
    next.exponentialSearchState ||
    next.fibonacciSearchState ||
    next.ternarySearchState
  ) {
    return false
  }
  switch (event.type) {
    case "search.started": {
      const linearMode = event.payload.mode as LinearSearchMode
      const search = createInitialSearchState(
        event.payload.target,
        linearMode,
        linearMode,
      )
      search.status = "initializing"
      next.searchState = search
      next.activeIndices = []
      next.completedIndices = []
      next.pointers = {}
      next.lastComparisonOutcome = null
      next.variables.target = {
        name: "target",
        value: event.payload.target,
        valueType: "number",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      next.variables.mode = {
        name: "mode",
        value: event.payload.mode,
        valueType: "string",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return true
    }

    case "search.element_visited": {
      const search = ensureSearchState(next)
      search.currentIndex = event.payload.index
      search.currentValue = event.payload.value
      search.comparisonResult = null
      search.status = "comparing"
      if (!search.visitedIndices.includes(event.payload.index)) {
        search.visitedIndices.push(event.payload.index)
      }
      next.readingIndex = event.payload.index
      next.activeIndices = [event.payload.index]
      next.pointers.i = {
        name: "i",
        index: event.payload.index,
        role: "primary",
      }
      return true
    }

    case "search.element_rejected": {
      const search = ensureSearchState(next)
      search.currentIndex = event.payload.index
      search.currentValue = event.payload.value
      search.comparisonResult = false
      search.status = "rejected"
      if (!search.rejectedIndices.includes(event.payload.index)) {
        search.rejectedIndices.push(event.payload.index)
      }
      search.history.push({
        stepIndex: event.stepIndex,
        index: event.payload.index,
        value: event.payload.value,
        target: event.payload.target,
        matched: false,
        mode: search.mode,
        latestMatchIndex: search.latestMatchIndex,
        matchingIndices: [...search.matchingIndices],
        note: `a[${event.payload.index}] = ${event.payload.value} !== ${event.payload.target}`,
      })
      next.activeIndices = [event.payload.index]
      next.lastComparisonOutcome = {
        leftIndex: event.payload.index,
        rightIndex: event.payload.index,
        leftValue: event.payload.value,
        rightValue: event.payload.target,
        swapRequired: false,
        mode: "search",
        searchTarget: event.payload.target,
        searchMatched: false,
      }
      return true
    }

    case "search.match_found": {
      const search = ensureSearchState(next)
      search.currentIndex = event.payload.index
      search.currentValue = event.payload.value
      search.comparisonResult = true
      search.status = "matched"
      if (!search.matchingIndices.includes(event.payload.index)) {
        search.matchingIndices.push(event.payload.index)
      }
      if (!next.completedIndices.includes(event.payload.index)) {
        next.completedIndices.push(event.payload.index)
      }
      next.activeIndices = [event.payload.index]
      next.lastComparisonOutcome = {
        leftIndex: event.payload.index,
        rightIndex: event.payload.index,
        leftValue: event.payload.value,
        rightValue: event.payload.target,
        swapRequired: false,
        mode: "search",
        searchTarget: event.payload.target,
        searchMatched: true,
      }
      return true
    }

    case "search.latest_match_updated": {
      const search = ensureSearchState(next)
      search.latestMatchIndex = event.payload.index
      search.comparisonResult = true
      search.status = "matched"
      search.history.push({
        stepIndex: event.stepIndex,
        index: event.payload.index,
        value: event.payload.value,
        target: search.target,
        matched: true,
        mode: search.mode,
        latestMatchIndex: event.payload.index,
        matchingIndices: [...search.matchingIndices],
        note: `Update lastMatch = ${event.payload.index}`,
      })
      next.variables.lastMatch = {
        name: "lastMatch",
        value: event.payload.index,
        valueType: "number",
        scope: "search",
        previousValue: event.payload.previousMatchIndex,
        changedAtStep: event.stepIndex,
      }
      return true
    }

    case "search.match_recorded": {
      const search = ensureSearchState(next)
      search.matchingIndices = [...event.payload.indices]
      search.latestMatchIndex = event.payload.index
      search.comparisonResult = true
      search.status = "matched"
      if (search.mode === "first") {
        search.history.push({
          stepIndex: event.stepIndex,
          index: event.payload.index,
          value: event.payload.value,
          target: search.target,
          matched: true,
          mode: search.mode,
          latestMatchIndex: event.payload.index,
          matchingIndices: [...event.payload.indices],
          note: `Matched at index ${event.payload.index}`,
        })
      } else if (search.mode === "all") {
        search.history.push({
          stepIndex: event.stepIndex,
          index: event.payload.index,
          value: event.payload.value,
          target: search.target,
          matched: true,
          mode: search.mode,
          latestMatchIndex: event.payload.index,
          matchingIndices: [...event.payload.indices],
          note: `Append index ${event.payload.index} -> [${event.payload.indices.join(", ")}]`,
        })
      }
      next.completedIndices = [...event.payload.indices]
      next.variables.matches = {
        name: "matches",
        value: [...event.payload.indices],
        valueType: "array",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return true
    }

    case "search.early_exit": {
      const search = ensureSearchState(next)
      search.earlyExited = true
      search.currentIndex = event.payload.matchedIndex
      search.status = "found"
      next.earlyExited = true
      next.activeIndices = [event.payload.matchedIndex]
      return true
    }

    case "search.range_exhausted": {
      const search = ensureSearchState(next)
      search.currentIndex = null
      search.currentValue = null
      search.comparisonResult = null
      search.status = search.matchingIndices.length > 0 ? "found" : "not-found"
      next.activeIndices = []
      return true
    }

    case "search.result_returned": {
      const search = ensureSearchState(next)
      const res = event.payload.result as LinearSearchResult
      search.result =
        res.mode === "all"
          ? {
              mode: "all",
              found: res.found,
              indices: [...res.indices],
            }
          : { mode: res.mode, found: res.found, index: res.index }
      search.status = res.found ? "found" : "not-found"
      next.activeIndices =
        res.mode === "all" ? [...res.indices] : res.found ? [res.index] : []
      next.variables.result = {
        name: "result",
        value: res.mode === "all" ? [...res.indices] : res.index,
        valueType: res.mode === "all" ? "array" : "number",
        scope: "search",
        changedAtStep: event.stepIndex,
      }
      return true
    }

    default:
      return false
  }
}

export function syncSearchSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  if (!next.searchState) return
  if (event.type === "execution.completed") {
    next.searchState.currentIndex = null
    next.searchState.currentValue = null
    next.searchState.status = next.searchState.result?.found
      ? "found"
      : "not-found"
    if (next.searchState.result?.found) {
      next.completedIndices =
        next.searchState.result.mode === "all"
          ? [...next.searchState.result.indices]
          : [next.searchState.result.index]
    }
  }
}
