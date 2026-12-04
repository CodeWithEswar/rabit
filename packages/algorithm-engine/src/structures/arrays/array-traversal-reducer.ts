import type { ExecutionEvent } from "../../core/events"
import type { UniversalVisualizationState } from "../../core/contracts"
import type {
  ArrayTraversalVisualizationState,
  TraversalAccumulator,
  TraversalDirection,
  TraversalOperation,
  TraversalResult,
} from "./array-traversal-state"

export function createInitialAccumulator(
  operation: TraversalOperation,
  target = 0,
): TraversalAccumulator {
  switch (operation) {
    case "sum":
      return { operation: "sum", sum: 0, additions: 0 }
    case "count":
      return { operation: "count", count: 0 }
    case "min":
      return {
        operation: "min",
        minimum: null,
        minIndex: null,
        candidateCount: 0,
      }
    case "max":
      return {
        operation: "max",
        maximum: null,
        maxIndex: null,
        candidateCount: 0,
      }
    case "average":
      return {
        operation: "average",
        sum: 0,
        count: 0,
        average: null,
        additions: 0,
        divided: false,
      }
    case "count-matching":
      return {
        operation: "count-matching",
        target,
        matchCount: 0,
        matchingIndices: [],
      }
    case "visit":
    default:
      return { operation: "visit" }
  }
}

function cloneAccumulator(acc: TraversalAccumulator): TraversalAccumulator {
  if (acc.operation === "count-matching") {
    return {
      ...acc,
      matchingIndices: [...acc.matchingIndices],
    }
  }
  return { ...acc }
}

function cloneResult(res: TraversalResult | null): TraversalResult | null {
  if (!res) return null
  if (res.operation === "count-matching") {
    return {
      ...res,
      matchingIndices: [...res.matchingIndices],
      visitedIndices: [...res.visitedIndices],
      visitedValues: [...res.visitedValues],
    }
  }
  return {
    ...res,
    visitedIndices: [...res.visitedIndices],
    visitedValues: [...res.visitedValues],
  }
}

export function createInitialArrayTraversalState(
  values: readonly number[],
  direction: TraversalDirection = "forward",
  stride = 1,
  operation: TraversalOperation = "sum",
  target?: number,
): ArrayTraversalVisualizationState {
  const safeStride = Math.max(1, Math.trunc(stride))
  const scheduledIndices: number[] = []
  if (direction === "forward") {
    for (let i = 0; i < values.length; i += safeStride) {
      scheduledIndices.push(i)
    }
  } else {
    for (let i = values.length - 1; i >= 0; i -= safeStride) {
      scheduledIndices.push(i)
    }
  }
  const scheduledSet = new Set(scheduledIndices)
  const skippedIndices = values
    .map((_, idx) => idx)
    .filter((idx) => !scheduledSet.has(idx))

  return {
    direction,
    stride: safeStride,
    operation,
    ...(operation === "count-matching" ? { target: target ?? 0 } : {}),
    scheduledIndices,
    skippedIndices,
    visitedIndices: [],
    completedVisitedIndices: [],
    visitedValues: [],
    visitedCount: 0,
    currentIndex: null,
    nextIndex: scheduledIndices[0] ?? null,
    currentValue: null,
    accumulator: createInitialAccumulator(operation, target ?? 0),
    result: null,
    lastOperationDetails: null,
    history: [],
    inputUnchanged: true,
  }
}

export function cloneArrayTraversalState(
  state: ArrayTraversalVisualizationState | null,
): ArrayTraversalVisualizationState | null {
  if (!state) return null
  return {
    ...state,
    scheduledIndices: [...state.scheduledIndices],
    skippedIndices: [...state.skippedIndices],
    visitedIndices: [...state.visitedIndices],
    completedVisitedIndices: [...state.completedVisitedIndices],
    visitedValues: [...state.visitedValues],
    accumulator: cloneAccumulator(state.accumulator),
    result: cloneResult(state.result),
    lastOperationDetails: state.lastOperationDetails
      ? { ...state.lastOperationDetails }
      : null,
    history: state.history.map((row) => ({ ...row })),
  }
}

function summarizeAccumulator(acc: TraversalAccumulator): string {
  switch (acc.operation) {
    case "visit":
      return "visit-only"
    case "sum":
      return `sum=${acc.sum}`
    case "count":
      return `count=${acc.count}`
    case "min":
      return acc.minimum === null
        ? "min=null"
        : `min=${acc.minimum}@${acc.minIndex}`
    case "max":
      return acc.maximum === null
        ? "max=null"
        : `max=${acc.maximum}@${acc.maxIndex}`
    case "average":
      return acc.average !== null
        ? `avg=${acc.average}`
        : `sum=${acc.sum}, count=${acc.count}`
    case "count-matching":
      return `matches=${acc.matchCount}`
  }
}

export function reduceArrayTraversalEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  const ts = next.arrayTraversalState
  if (!ts) return false

  switch (event.type) {
    case "traversal.initialized": {
      ts.direction = event.payload.direction
      ts.stride = event.payload.stride
      ts.operation = event.payload.operation
      ts.target = event.payload.target
      ts.scheduledIndices = [...event.payload.scheduledIndices]
      ts.skippedIndices = [...event.payload.skippedIndices]
      ts.visitedIndices = []
      ts.completedVisitedIndices = []
      ts.visitedValues = []
      ts.visitedCount = 0
      ts.currentIndex = null
      ts.nextIndex = ts.scheduledIndices[0] ?? null
      ts.currentValue = null
      ts.accumulator = createInitialAccumulator(
        event.payload.operation,
        event.payload.target ?? 0,
      )
      ts.result = null
      ts.lastOperationDetails = {
        label: "Traversal initialized",
        detail: `${event.payload.direction} direction · stride ${event.payload.stride} · ${event.payload.scheduledIndices.length} scheduled visits`,
      }
      ts.history = []
      return true
    }

    case "accumulator.initialized": {
      ts.accumulator = cloneAccumulator(event.payload.accumulator)
      ts.lastOperationDetails = {
        label: "Accumulator initialized",
        detail: event.payload.detail,
        formula: event.payload.formula,
        nextValue: summarizeAccumulator(ts.accumulator),
      }
      return true
    }

    case "accumulator.updated": {
      ts.accumulator = cloneAccumulator(event.payload.accumulator)
      ts.lastOperationDetails = {
        label: event.payload.label,
        detail: event.payload.detail,
        formula: event.payload.formula,
        previousValue: event.payload.previousValue,
        currentValue: event.payload.currentValue,
        nextValue: event.payload.nextValue,
      }
      return true
    }

    case "traversal.element.completed": {
      if (!ts.completedVisitedIndices.includes(event.payload.index)) {
        ts.completedVisitedIndices.push(event.payload.index)
      }
      if (!next.completedIndices.includes(event.payload.index)) {
        next.completedIndices.push(event.payload.index)
      }
      ts.history.push({
        stepIndex: event.stepIndex,
        index: event.payload.index,
        value: event.payload.value,
        operation: ts.operation,
        accumulatorSummary: summarizeAccumulator(ts.accumulator),
        explanation: event.explanation.summary,
      })
      return true
    }

    case "traversal.result": {
      ts.result = cloneResult(event.payload.result)
      ts.currentIndex = null
      ts.currentValue = null
      ts.nextIndex = null
      delete next.pointers.i
      next.activeIndices = []
      ts.lastOperationDetails = {
        label: "Traversal complete",
        detail: event.explanation.summary,
        nextValue: summarizeAccumulator(ts.accumulator),
      }
      return true
    }

    default:
      return false
  }
}

export function syncArrayTraversalSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): void {
  const ts = next.arrayTraversalState
  if (!ts) return

  if (event.type === "pointer.move") {
    ts.currentIndex = event.payload.index
    const slotItem = next.slots[event.payload.index] ?? next.items[event.payload.index]
    ts.currentValue = slotItem ? slotItem.value : null
    const posInSchedule = ts.scheduledIndices.indexOf(event.payload.index)
    ts.nextIndex =
      posInSchedule >= 0 && posInSchedule + 1 < ts.scheduledIndices.length
        ? (ts.scheduledIndices[posInSchedule + 1] ?? null)
        : null
    ts.lastOperationDetails = {
      label: `Pointer move -> [${event.payload.index}]`,
      detail: event.explanation.summary,
    }
    return
  }

  if (event.type === "element.read") {
    const idx = event.payload.index
    if (!ts.visitedIndices.includes(idx)) {
      ts.visitedIndices.push(idx)
      ts.visitedValues.push(event.payload.value)
      ts.visitedCount = ts.visitedIndices.length
    }
    ts.currentIndex = idx
    ts.currentValue = event.payload.value
    ts.lastOperationDetails = {
      label: `Read A[${idx}] = ${event.payload.value}`,
      detail: event.explanation.summary,
      currentValue: String(event.payload.value),
    }
    return
  }

  if (event.type === "execution.completed") {
    ts.currentIndex = null
    ts.currentValue = null
    ts.nextIndex = null
    delete next.pointers.i
    next.activeIndices = []
  }
}
