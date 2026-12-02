import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  JumpBlock,
  JumpSearchResult,
  JumpSearchVisualizationState,
  JumpStrategy,
} from "./jump-search-state"

export function createInitialJumpSearchState(
  target: number,
  strategy: JumpStrategy = "automatic",
  jumpSize: number | null = null,
  customJumpSize: number | null = null,
  arrayLength = 0,
): JumpSearchVisualizationState {
  return {
    target,
    strategy,
    jumpSize,
    customJumpSize,
    arrayLength,
    blockCount: jumpSize && arrayLength > 0 ? Math.ceil(arrayLength / jumpSize) : 0,
    phase: "ready",
    currentBlockIndex: null,
    previousEndpointIndex: null,
    blockStart: null,
    blockEnd: null,
    endpointIndex: null,
    scanIndex: null,
    candidateBlock: null,
    blocks: [],
    eliminatedBlocks: [],
    eliminatedIndices: [],
    probedIndices: [],
    endpointProbedIndices: [],
    scanProbedIndices: [],
    activeComparison: null,
    result: null,
    history: [],
    jumpArc: null,
  }
}

export function cloneJumpSearchState(
  state: JumpSearchVisualizationState | null,
): JumpSearchVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    candidateBlock: state.candidateBlock ? { ...state.candidateBlock } : null,
    blocks: state.blocks.map((block) => ({ ...block })),
    eliminatedBlocks: [...state.eliminatedBlocks],
    eliminatedIndices: [...state.eliminatedIndices],
    probedIndices: [...state.probedIndices],
    endpointProbedIndices: [...state.endpointProbedIndices],
    scanProbedIndices: [...state.scanProbedIndices],
    activeComparison: state.activeComparison
      ? { ...state.activeComparison }
      : null,
    result: state.result
      ? {
          ...state.result,
          candidateBlock: state.result.candidateBlock
            ? { ...state.result.candidateBlock }
            : null,
        }
      : null,
    history: state.history.map((entry) => ({ ...entry })),
    jumpArc: state.jumpArc ? { ...state.jumpArc } : null,
  }
}

function ensureJumpSearchState(
  next: UniversalVisualizationState,
): JumpSearchVisualizationState {
  if (next.jumpSearchState) return next.jumpSearchState
  const rawTarget = next.variables.target?.value
  const target = typeof rawTarget === "number" ? rawTarget : 0
  const created = createInitialJumpSearchState(
    target,
    "automatic",
    null,
    null,
    next.items.length,
  )
  next.jumpSearchState = created
  return created
}

function syncJumpPointers(
  next: UniversalVisualizationState,
  js: JumpSearchVisualizationState,
) {
  const pointers: UniversalVisualizationState["pointers"] = {}
  if (
    js.endpointIndex !== null &&
    js.phase !== "found" &&
    js.phase !== "not-found" &&
    js.phase !== "completed"
  ) {
    pointers.end = {
      name: "end-1",
      index: js.endpointIndex,
      role: "pivot",
    }
  }
  if (
    js.scanIndex !== null &&
    js.phase !== "not-found" &&
    js.phase !== "completed"
  ) {
    pointers.scan = {
      name: js.phase === "found" ? "found" : "i",
      index: js.scanIndex,
      role: "primary",
    }
  }
  next.pointers = pointers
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

export function reduceJumpSearchEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "search.started": {
      if (event.payload.mode !== "jump") return false
      const strategy: JumpStrategy =
        event.payload.implementation === "custom" ? "custom" : "automatic"
      const js = createInitialJumpSearchState(
        event.payload.target,
        strategy,
        null,
        null,
        event.payload.elementCount,
      )
      js.phase = "initializing"
      next.jumpSearchState = js
      next.searchState = null
      next.binarySearchState = null
      next.activeIndices = []
      next.completedIndices = []
      next.comparingIndices = null
      next.pointers = {}
      next.lastComparisonOutcome = null
      next.ranges = {}
      setVar(next, "n", event.payload.elementCount, "number", event.stepIndex)
      setVar(next, "target", event.payload.target, "number", event.stepIndex)
      setVar(next, "strategy", strategy, "string", event.stepIndex)
      return true
    }

    case "jump.size_calculated": {
      const js = ensureJumpSearchState(next)
      js.strategy = event.payload.strategy
      js.jumpSize = event.payload.jumpSize
      js.customJumpSize = event.payload.customJumpSize
      js.arrayLength = event.payload.elementCount
      js.blockCount = event.payload.blockCount
      js.phase = "jumping"
      setVar(next, "step", event.payload.jumpSize, "number", event.stepIndex)
      setVar(next, "blocks", event.payload.blockCount, "number", event.stepIndex)
      return true
    }

    case "jump.partition_initialized": {
      const js = ensureJumpSearchState(next)
      js.blocks = event.payload.blocks.map(
        (b): JumpBlock => ({
          index: b.index,
          start: b.start,
          end: b.end,
          endpoint: b.endpoint,
          length: b.length,
          status: "unvisited",
        }),
      )
      js.blockCount = js.blocks.length
      return true
    }

    case "jump.block_selected": {
      const js = ensureJumpSearchState(next)
      js.phase = "jumping"
      js.currentBlockIndex = event.payload.blockIndex
      js.blockStart = event.payload.start
      js.blockEnd = event.payload.end
      js.endpointIndex = event.payload.endpoint
      js.activeComparison = null
      for (const blk of js.blocks) {
        if (blk.index === event.payload.blockIndex) {
          blk.status = "active"
        } else if (blk.status === "active") {
          blk.status = js.eliminatedBlocks.includes(blk.index)
            ? "eliminated"
            : "unvisited"
        }
      }
      js.jumpArc =
        event.payload.fromEndpoint !== null
          ? {
              fromIndex: event.payload.fromEndpoint,
              toIndex: event.payload.endpoint,
              blockIndex: event.payload.blockIndex,
            }
          : null
      next.activeRangeBounds = [event.payload.start, event.payload.end - 1]
      next.activeIndices = [event.payload.endpoint]
      next.ranges = {
        active: {
          id: `jump-block-${event.payload.blockIndex}`,
          start: event.payload.start,
          end: event.payload.end - 1,
          label: `Block ${event.payload.blockIndex} [${event.payload.start}, ${event.payload.end})`,
          tone: "active",
        },
      }
      setVar(next, "block", event.payload.blockIndex, "number", event.stepIndex)
      setVar(next, "start", event.payload.start, "number", event.stepIndex)
      setVar(next, "end", event.payload.end, "number", event.stepIndex)
      syncJumpPointers(next, js)
      return true
    }

    case "jump.endpoint_selected": {
      const js = ensureJumpSearchState(next)
      js.endpointIndex = event.payload.endpoint
      if (!js.endpointProbedIndices.includes(event.payload.endpoint)) {
        js.endpointProbedIndices.push(event.payload.endpoint)
      }
      if (!js.probedIndices.includes(event.payload.endpoint)) {
        js.probedIndices.push(event.payload.endpoint)
      }
      next.readingIndex = event.payload.endpoint
      next.activeIndices = [event.payload.endpoint]
      setVar(next, "endpoint", event.payload.endpoint, "number", event.stepIndex)
      setVar(next, "a[end-1]", event.payload.value, "number", event.stepIndex)
      syncJumpPointers(next, js)
      return true
    }

    case "jump.block_eliminated": {
      const js = ensureJumpSearchState(next)
      if (!js.eliminatedBlocks.includes(event.payload.blockIndex)) {
        js.eliminatedBlocks.push(event.payload.blockIndex)
      }
      for (let i = event.payload.start; i < event.payload.end; i++) {
        if (!js.eliminatedIndices.includes(i)) {
          js.eliminatedIndices.push(i)
        }
      }
      const blk = js.blocks.find((b) => b.index === event.payload.blockIndex)
      if (blk) blk.status = "eliminated"
      js.previousEndpointIndex = event.payload.endpoint
      js.activeComparison = {
        index: event.payload.endpoint,
        value: event.payload.endpointValue,
        target: event.payload.target,
        operator: "<",
        passed: true,
        phase: "jump",
      }
      js.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        kind: "jump",
        blockIndex: event.payload.blockIndex,
        blockStart: event.payload.start,
        blockEnd: event.payload.end,
        endpointIndex: event.payload.endpoint,
        index: event.payload.endpoint,
        value: event.payload.endpointValue,
        target: event.payload.target,
        predicateText: `${event.payload.endpointValue} < ${event.payload.target}`,
        predicateResult: true,
        note: `Eliminate block ${event.payload.blockIndex} [${event.payload.start}, ${event.payload.end})`,
      })
      next.comparingIndices = null
      return true
    }

    case "jump.block_advanced": {
      const js = ensureJumpSearchState(next)
      js.previousEndpointIndex = event.payload.fromEndpoint
      js.jumpArc = {
        fromIndex: event.payload.fromEndpoint,
        toIndex: event.payload.toEndpoint,
        blockIndex: event.payload.toBlockIndex,
      }
      return true
    }

    case "jump.candidate_block_found": {
      const js = ensureJumpSearchState(next)
      js.candidateBlock = {
        start: event.payload.start,
        end: event.payload.end,
      }
      js.blockStart = event.payload.start
      js.blockEnd = event.payload.end
      js.endpointIndex = event.payload.endpoint
      js.jumpArc = null
      const blk = js.blocks.find((b) => b.index === event.payload.blockIndex)
      if (blk) blk.status = "candidate"
      js.activeComparison = {
        index: event.payload.endpoint,
        value: event.payload.endpointValue,
        target: event.payload.target,
        operator: "<",
        passed: false,
        phase: "jump",
      }
      js.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        kind: "jump",
        blockIndex: event.payload.blockIndex,
        blockStart: event.payload.start,
        blockEnd: event.payload.end,
        endpointIndex: event.payload.endpoint,
        index: event.payload.endpoint,
        value: event.payload.endpointValue,
        target: event.payload.target,
        predicateText: `${event.payload.endpointValue} < ${event.payload.target}`,
        predicateResult: false,
        note: `Candidate block ${event.payload.blockIndex} [${event.payload.start}, ${event.payload.end}) detected`,
      })
      next.ranges = {
        candidate: {
          id: `jump-candidate-${event.payload.blockIndex}`,
          start: event.payload.start,
          end: event.payload.end - 1,
          label: `Candidate block [${event.payload.start}, ${event.payload.end})`,
          tone: "partition",
        },
      }
      next.comparingIndices = null
      return true
    }

    case "jump.scan_started": {
      const js = ensureJumpSearchState(next)
      js.phase = "scanning"
      js.scanIndex = event.payload.start
      js.activeComparison = null
      next.activeIndices = [event.payload.start]
      next.activeRangeBounds = [event.payload.start, event.payload.end - 1]
      setVar(next, "i", event.payload.start, "number", event.stepIndex)
      syncJumpPointers(next, js)
      return true
    }

    case "jump.scan_advanced": {
      const js = ensureJumpSearchState(next)
      js.phase = "scanning"
      js.scanIndex = event.payload.toIndex
      js.activeComparison = null
      next.activeIndices = [event.payload.toIndex]
      setVar(next, "i", event.payload.toIndex, "number", event.stepIndex)
      syncJumpPointers(next, js)
      return true
    }

    case "search.match_found": {
      if (!next.jumpSearchState) return false
      const js = next.jumpSearchState
      js.phase = "found"
      js.scanIndex = event.payload.index
      const blk =
        js.currentBlockIndex !== null
          ? js.blocks.find((b) => b.index === js.currentBlockIndex)
          : undefined
      if (blk) blk.status = "scanned"
      js.activeComparison = {
        index: event.payload.index,
        value: event.payload.value,
        target: event.payload.target,
        operator: "===",
        passed: true,
        phase: "scan",
      }
      js.history.push({
        id: event.id,
        stepIndex: event.stepIndex,
        kind: "result",
        blockIndex: js.currentBlockIndex ?? 0,
        blockStart: js.blockStart ?? 0,
        blockEnd: js.blockEnd ?? 0,
        endpointIndex: js.endpointIndex ?? event.payload.index,
        index: event.payload.index,
        value: event.payload.value,
        target: event.payload.target,
        predicateText: `${event.payload.value} === ${event.payload.target}`,
        predicateResult: true,
        note: `Match found at index [${event.payload.index}]`,
      })
      next.completedIndices = [event.payload.index]
      next.activeIndices = [event.payload.index]
      next.comparingIndices = null
      next.ranges = {
        found: {
          id: `jump-found-${event.payload.index}`,
          start: event.payload.index,
          end: event.payload.index,
          label: `Match at [${event.payload.index}]`,
          tone: "sorted",
        },
      }
      syncJumpPointers(next, js)
      return true
    }

    case "search.early_exit": {
      if (!next.jumpSearchState) return false
      const js = next.jumpSearchState
      if (event.payload.matchedIndex < 0) {
        js.phase = "not-found"
        js.activeComparison = {
          index: js.scanIndex ?? 0,
          value: event.payload.value,
          target: js.target,
          operator: ">",
          passed: true,
          phase: "scan",
        }
        js.history.push({
          id: event.id,
          stepIndex: event.stepIndex,
          kind: "result",
          blockIndex: js.currentBlockIndex ?? 0,
          blockStart: js.blockStart ?? 0,
          blockEnd: js.blockEnd ?? 0,
          endpointIndex: js.endpointIndex ?? 0,
          index: js.scanIndex ?? 0,
          value: event.payload.value,
          target: js.target,
          predicateText: `${event.payload.value} > ${js.target}`,
          predicateResult: true,
          note: `Sorted invariant: remaining elements exceed ${js.target}; stop early`,
        })
      }
      next.earlyExited = true
      next.comparingIndices = null
      syncJumpPointers(next, js)
      return true
    }

    case "search.range_exhausted": {
      if (!next.jumpSearchState) return false
      const js = next.jumpSearchState
      js.phase = "not-found"
      js.scanIndex = null
      next.activeIndices = []
      next.comparingIndices = null
      syncJumpPointers(next, js)
      return true
    }

    case "search.result_returned": {
      if (!next.jumpSearchState) return false
      const js = next.jumpSearchState
      const res = event.payload.result as JumpSearchResult
      js.result = {
        found: res.found,
        index: res.index,
        jumpSize: res.jumpSize,
        candidateBlock: res.candidateBlock ? { ...res.candidateBlock } : null,
      }
      js.phase = res.found ? "found" : "not-found"
      js.jumpArc = null
      if (res.found) {
        next.completedIndices = [res.index]
        next.activeIndices = [res.index]
      } else {
        next.completedIndices = []
        next.activeIndices = []
      }
      setVar(next, "result", res.index, "number", event.stepIndex)
      syncJumpPointers(next, js)
      return true
    }

    default:
      return false
  }
}

export function syncJumpSearchSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const js = next.jumpSearchState
  if (!js) return

  if (event.type === "element.read") {
    const idx = event.payload.index
    if (js.phase === "scanning") {
      js.scanIndex = idx
      if (!js.scanProbedIndices.includes(idx)) {
        js.scanProbedIndices.push(idx)
      }
      setVar(next, "i", idx, "number", event.stepIndex)
      setVar(next, "a[i]", event.payload.value, "number", event.stepIndex)
    }
    if (!js.probedIndices.includes(idx)) {
      js.probedIndices.push(idx)
    }
    next.activeIndices = [idx]
    syncJumpPointers(next, js)
  } else if (event.type === "element.compare") {
    const idx = event.payload.leftIndex
    const leftValue = event.payload.leftValue
    const target = event.payload.rightValue ?? js.target
    if (js.phase === "scanning") {
      const equalMatch = leftValue === target
      const operator =
        event.locationKey === "scan-greater-exit" ? ">" : "==="
      const passed = operator === ">" ? event.payload.outcome === "gt" : equalMatch
      js.activeComparison = {
        index: idx,
        value: leftValue,
        target,
        operator,
        passed,
        phase: "scan",
      }
      if (!passed && operator === ">") {
        js.history.push({
          id: event.id,
          stepIndex: event.stepIndex,
          kind: "scan",
          blockIndex: js.currentBlockIndex ?? 0,
          blockStart: js.blockStart ?? 0,
          blockEnd: js.blockEnd ?? 0,
          endpointIndex: js.endpointIndex ?? idx,
          index: idx,
          value: leftValue,
          target,
          predicateText: `${leftValue} === ${target} -> false, ${leftValue} > ${target} -> false`,
          predicateResult: false,
          note: `Scan [${idx}] = ${leftValue}; advance scan pointer`,
        })
      }
    } else {
      js.activeComparison = {
        index: idx,
        value: leftValue,
        target,
        operator: "<",
        passed: leftValue < target,
        phase: "jump",
      }
    }
  } else if (event.type === "execution.completed") {
    js.phase = "completed"
    js.jumpArc = null
    js.activeComparison = null
    next.comparingIndices = null
    next.pointers = {}
    if (js.result?.found) {
      next.completedIndices = [js.result.index]
    }
  }
}
